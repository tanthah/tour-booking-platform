const mongoose = require('mongoose');
const Review = require('../models/review.model');
const User = require('../../auth/models/user.model');
const Tour = require('../../tours/models/tour.model');
const { MAX_SEARCH_LENGTH, escapeRegex } = require('./review.helper');

class ReviewAdminService {
  /**
   * [Admin] Lấy danh sách tất cả đánh giá kèm bộ lọc, tìm kiếm đa trường & thống kê trạng thái
   */
  async getAdminReviews(queryParams = {}) {
    const safePage = Math.max(1, Number(queryParams.page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(queryParams.limit) || 15));
    const { tourId, rating, status, search } = queryParams;

    const filter = { deleted_at: null };
    if (tourId && mongoose.Types.ObjectId.isValid(tourId)) {
      filter.tour_id = new mongoose.Types.ObjectId(tourId);
    }
    if (rating) {
      filter.rating = Number(rating);
    }
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      filter.status = status;
    }

    const rawSearch = typeof search === 'string' ? search.trim().slice(0, MAX_SEARCH_LENGTH) : '';
    if (rawSearch) {
      const regex = new RegExp(escapeRegex(rawSearch), 'i');
      const [matchedUsers, matchedTours] = await Promise.all([
        User.find({ full_name: regex }).select('_id').limit(100).lean(),
        Tour.find({ $or: [{ title: regex }, { code: regex }] }).select('_id').limit(100).lean(),
      ]);

      const orConditions = [{ comment: regex }];
      if (matchedUsers.length > 0) {
        orConditions.push({ user_id: { $in: matchedUsers.map((u) => u._id) } });
      }
      if (matchedTours.length > 0) {
        orConditions.push({ tour_id: { $in: matchedTours.map((t) => t._id) } });
      }
      filter.$or = orConditions;
    }

    const skip = (safePage - 1) * safeLimit;

    const [reviews, total, statusCounts] = await Promise.all([
      Review.find(filter)
        .populate('user_id', 'full_name email phone')
        .populate('tour_id', 'title code destination_location')
        .populate('order_id', 'order_code')
        .populate('reply.replied_by', 'full_name')
        .sort({ created_at: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Review.countDocuments(filter),
      Review.aggregate([
        { $match: { deleted_at: null } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = { total: 0, approved: 0, pending: 0, rejected: 0 };
    statusCounts.forEach((item) => {
      if (item._id in summary) summary[item._id] = item.count;
      summary.total += item.count;
    });

    return {
      reviews,
      summary,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
    };
  }

  /**
   * [Admin] Cập nhật trạng thái duyệt/ẩn của đánh giá
   */
  async updateReviewStatus(reviewId, status) {
    const review = await Review.findOne({ _id: reviewId, deleted_at: null });
    if (!review) {
      const error = new Error('Không tìm thấy đánh giá');
      error.statusCode = 404;
      throw error;
    }

    review.status = status;
    await review.save();
    return review;
  }

  /**
   * [Admin] Phản hồi đánh giá của khách hàng
   */
  async replyToReview(reviewId, adminUserId, content) {
    const review = await Review.findOne({ _id: reviewId, deleted_at: null });
    if (!review) {
      const error = new Error('Không tìm thấy đánh giá');
      error.statusCode = 404;
      throw error;
    }

    review.reply = {
      content: content.trim(),
      replied_by: adminUserId,
      replied_at: new Date(),
    };
    await review.save();

    return Review.findById(review._id)
      .populate('user_id', 'full_name email phone')
      .populate('tour_id', 'title code destination_location')
      .populate('order_id', 'order_code')
      .populate('reply.replied_by', 'full_name')
      .lean();
  }
}

module.exports = new ReviewAdminService();
