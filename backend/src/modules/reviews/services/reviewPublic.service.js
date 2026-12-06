const mongoose = require('mongoose');
const Review = require('../models/review.model');
const Tour = require('../../tours/models/tour.model');
const {
  MAX_SEARCH_LENGTH,
  escapeRegex,
  formatPublicReview,
  formatPublicTour,
  buildRatingStats,
} = require('./review.helper');

const MAX_MATCHED_TOURS = 50;

const SORT_MAP = {
  newest: { created_at: -1, _id: -1 },
  highest: { rating: -1, created_at: -1, _id: -1 },
  lowest: { rating: 1, created_at: -1, _id: -1 },
};

const parseBoolean = (val) => {
  if (val === true) return true;
  const normalized = String(val || '').toLowerCase();
  return normalized === 'true' || normalized === '1';
};

class ReviewPublicService {
  /**
   * Lấy danh sách đánh giá công khai toàn hệ thống (dùng chung cho Trang chủ & /reviews)
   * Hỗ trợ: page, limit, rating, tourId, search (tên/mã tour), sort, includeStats
   */
  async getPublicReviews(queryParams = {}) {
    const safePage = Math.max(1, Number(queryParams.page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(queryParams.limit) || 10));
    const ratingNum = queryParams.rating ? Number(queryParams.rating) : null;
    const validRating = ratingNum >= 1 && ratingNum <= 5 ? ratingNum : null;
    const tourId =
      queryParams.tourId && mongoose.Types.ObjectId.isValid(queryParams.tourId)
        ? new mongoose.Types.ObjectId(queryParams.tourId)
        : null;
    const rawSearch =
      typeof queryParams.search === 'string'
        ? queryParams.search.trim().slice(0, MAX_SEARCH_LENGTH)
        : '';
    const sortKey = SORT_MAP[queryParams.sort] ? queryParams.sort : 'newest';
    const includeStats = parseBoolean(queryParams.includeStats);

    const baseFilter = {
      status: 'approved',
      deleted_at: null,
    };

    // Tìm theo tên hoặc mã tour (truy vấn Tour lấy _id trước rồi lọc $in)
    if (rawSearch) {
      const escaped = escapeRegex(rawSearch);
      const regex = new RegExp(escaped, 'i');
      const matchedTours = await Tour.find({
        $or: [{ title: regex }, { code: regex }],
      })
        .select('_id')
        .limit(MAX_MATCHED_TOURS)
        .lean();

      const matchedIds = matchedTours.map((t) => t._id);

      if (tourId) {
        const hasMatch = matchedIds.some((id) => String(id) === String(tourId));
        if (!hasMatch) {
          return this.buildEmptyResponse(safePage, safeLimit, includeStats, tourId);
        }
        baseFilter.tour_id = tourId;
      } else {
        if (!matchedIds.length) {
          return this.buildEmptyResponse(safePage, safeLimit, includeStats, null);
        }
        baseFilter.tour_id = { $in: matchedIds };
      }
    } else if (tourId) {
      baseFilter.tour_id = tourId;
    }

    const listFilter = { ...baseFilter };
    if (validRating) {
      listFilter.rating = validRating;
    }

    const skip = (safePage - 1) * safeLimit;

    const [rawReviews, totalItems, statsAgg, selectedTourDoc] = await Promise.all([
      Review.find(listFilter)
        .populate('user_id', 'full_name avatar_url')
        .populate('tour_id', 'title code destination_location main_image status deleted_at')
        .sort(SORT_MAP[sortKey])
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Review.countDocuments(listFilter),
      includeStats
        ? Review.aggregate([
            { $match: baseFilter },
            { $group: { _id: '$rating', count: { $sum: 1 } } },
          ])
        : Promise.resolve(null),
      includeStats && tourId
        ? Tour.findById(tourId)
            .select('title code destination_location main_image status deleted_at')
            .lean()
        : Promise.resolve(null),
    ]);

    const items = rawReviews.map(formatPublicReview);
    const totalPages = totalItems > 0 ? Math.ceil(totalItems / safeLimit) : 0;

    const result = {
      items,
      pagination: {
        page: safePage,
        limit: safeLimit,
        totalItems,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1 && totalPages > 0,
      },
    };

    if (includeStats) {
      result.stats = buildRatingStats(statsAgg || []);
      if (selectedTourDoc) {
        result.selectedTour = formatPublicTour(selectedTourDoc);
      }
    }

    return result;
  }

  async buildEmptyResponse(page, limit, includeStats, tourId) {
    const result = {
      items: [],
      pagination: {
        page,
        limit,
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };

    if (includeStats) {
      result.stats = buildRatingStats([]);
      if (tourId) {
        const selectedTourDoc = await Tour.findById(tourId)
          .select('title code destination_location main_image status deleted_at')
          .lean();
        if (selectedTourDoc) {
          result.selectedTour = formatPublicTour(selectedTourDoc);
        }
      }
    }

    return result;
  }
}

module.exports = new ReviewPublicService();
