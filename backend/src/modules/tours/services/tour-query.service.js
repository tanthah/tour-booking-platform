const Tour = require('../models/tour.model');
const Category = require('../models/category.model');
const TourDeparture = require('../../departures/models/tourDeparture.model');
const Order = require('../../bookings/models/order.model');
const { buildMongoRegexFilter } = require('../../../common/utils/regex.util');

const parseVietnamDayRange = (dateStr) => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr).trim())) {
    return null;
  }
  const clean = String(dateStr).trim();
  const start = new Date(`${clean}T00:00:00+07:00`);
  const end = new Date(`${clean}T23:59:59.999+07:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }
  return { start, end };
};

/**
 * TourQueryService — Xử lý truy vấn, tìm kiếm, lọc, sắp xếp và gợi ý Tour tương tự.
 * Giải quyết HIGH-07 (departure_date, sort=popular, similar tours) và MED-04 (escape regex).
 */
class TourQueryService {
  async getPublishedTours(queryParams = {}) {
    const {
      page = 1,
      limit = 12,
      category_id,
      category_slug,
      category,
      region,
      search,
      sort,
      min_price,
      max_price,
      departure_date,
      min_slots,
    } = queryParams;

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));
    const filter = { status: 'ACTIVE', deleted_at: null };

    // 1. Lọc danh mục (mở rộng danh mục con nếu chọn danh mục cha)
    if (category_id) {
      const targetCat = await Category.findOne({ _id: category_id, deleted_at: null }).select('_id code');
      const children = await Category.find({ parent_id: category_id, deleted_at: null }).select('_id');
      const catIds = [category_id, ...children.map((c) => c._id)];
      if (targetCat?.code) {
        filter.$or = [{ category_id: { $in: catIds } }, { category: targetCat.code.toUpperCase() }];
      } else {
        filter.category_id = { $in: catIds };
      }
    } else if (category_slug) {
      const targetCat = await Category.findOne({ slug: category_slug.toLowerCase(), deleted_at: null }).select('_id code');
      if (targetCat) {
        const children = await Category.find({ parent_id: targetCat._id, deleted_at: null }).select('_id');
        const catIds = [targetCat._id, ...children.map((c) => c._id)];
        if (targetCat.code) {
          filter.$or = [{ category_id: { $in: catIds } }, { category: targetCat.code.toUpperCase() }];
        } else {
          filter.category_id = { $in: catIds };
        }
      } else {
        filter.region = category_slug;
      }
    } else if (category) {
      try {
        const root = await Category.findOne({
          $or: [{ code: category.toUpperCase() }, { slug: category.toLowerCase() }],
          deleted_at: null,
        });
        if (root) {
          const children = await Category.find({ parent_id: root._id, deleted_at: null }).select('_id');
          const catIds = [root._id, ...children.map((c) => c._id)];
          filter.$or = [{ category_id: { $in: catIds } }, { category: category.toUpperCase() }];
        } else {
          filter.category = category;
        }
      } catch {
        filter.category = category;
      }
    }

    if (region) filter.region = region;

    // 2. Lọc theo khoảng giá
    if (min_price || max_price) {
      filter.sale_price = {};
      if (min_price) filter.sale_price.$gte = Number(min_price);
      if (max_price) filter.sale_price.$lte = Number(max_price);
    }

    // 3. Lọc theo lịch khởi hành và số chỗ còn lại (HIGH-07: departure_date / min_slots)
    const hasDepartureDate = Boolean(departure_date && String(departure_date).trim());
    const minSlotsNum = Number(min_slots);
    const hasMinSlots = Number.isFinite(minSlotsNum) && minSlotsNum > 1;
    if (hasDepartureDate || hasMinSlots) {
      const requiredSlots = hasMinSlots ? Math.floor(minSlotsNum) : 1;
      const depFilter = {
        status: 'OPEN',
        deleted_at: null,
        $expr: {
          $gte: [
            { $subtract: ['$total_slots', { $add: ['$booked_slots', '$reserved_slots'] }] },
            requiredSlots,
          ],
        },
      };

      if (hasDepartureDate) {
        const range = parseVietnamDayRange(departure_date);
        if (!range) {
          return this._emptyPaginated(safePage, safeLimit);
        }
        depFilter.start_datetime = { $gte: range.start, $lte: range.end };
      }

      const matchedTourIds = await TourDeparture.find(depFilter).distinct('product_id');
      if (!matchedTourIds.length) {
        return this._emptyPaginated(safePage, safeLimit);
      }
      filter._id = { $in: matchedTourIds };
    }

    // 4. Tìm kiếm an toàn (MED-04: escape $regex)
    const safeSearch = buildMongoRegexFilter(search);
    if (safeSearch) {
      const searchCondition = [
        { title: safeSearch },
        { destination_location: safeSearch },
        { code: safeSearch },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
        delete filter.$or;
      } else {
        filter.$or = searchCondition;
      }
    }

    const skip = (safePage - 1) * safeLimit;

    // 5. Sắp xếp đặc biệt: popular (độ phổ biến) hoặc departure_date_asc (khởi hành sớm nhất)
    if (sort === 'popular') {
      return this._querySortedByPopularity(filter, safePage, safeLimit, skip);
    }
    if (sort === 'departure_date_asc') {
      return this._querySortedByEarliestDeparture(filter, safePage, safeLimit, skip);
    }

    const sortOption = this._buildSortOption(sort);
    const [tours, total] = await Promise.all([
      Tour.find(filter)
        .populate('category_id', 'name slug parent_id')
        .sort(sortOption)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Tour.countDocuments(filter),
    ]);

    return {
      tours,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  async getPublishedTourById(tourId) {
    const tour = await Tour.findOne({
      _id: tourId,
      status: 'ACTIVE',
      deleted_at: null,
    })
      .populate('category_id', 'name slug parent_id')
      .lean();

    if (!tour) {
      const error = new Error('Tour không tồn tại hoặc chưa được công khai');
      error.statusCode = 404;
      throw error;
    }
    return tour;
  }

  /**
   * Q4e (I.2 #8): Lấy danh sách tour tương tự cùng danh mục / khoảng giá.
   */
  async getSimilarTours(tourId, limit = 4) {
    const safeLimit = Math.min(12, Math.max(1, Number(limit) || 4));
    const currentTour = await Tour.findOne({
      _id: tourId,
      status: 'ACTIVE',
      deleted_at: null,
    })
      .select('_id category_id category region sale_price original_price')
      .lean();

    if (!currentTour) {
      const error = new Error('Tour không tồn tại hoặc chưa được công khai');
      error.statusCode = 404;
      throw error;
    }

    const basePrice = currentTour.sale_price ?? currentTour.original_price ?? 0;
    const minPrice = Math.max(0, Math.round(basePrice * 0.6));
    const maxPrice = basePrice > 0 ? Math.round(basePrice * 1.4) : Number.MAX_SAFE_INTEGER;

    const orClauses = [];
    if (currentTour.category_id) orClauses.push({ category_id: currentTour.category_id });
    if (currentTour.category) orClauses.push({ category: currentTour.category });
    if (basePrice > 0) orClauses.push({ sale_price: { $gte: minPrice, $lte: maxPrice } });

    const candidateFilter = {
      _id: { $ne: currentTour._id },
      status: 'ACTIVE',
      deleted_at: null,
      ...(orClauses.length ? { $or: orClauses } : {}),
    };

    let candidates = await Tour.find(candidateFilter)
      .populate('category_id', 'name slug parent_id')
      .sort({ is_hot: -1, created_at: -1 })
      .limit(30)
      .lean();

    // Bổ sung fallback nếu số lượng ứng viên quá ít
    if (candidates.length < safeLimit) {
      const existingIds = [currentTour._id, ...candidates.map((c) => c._id)];
      const fallback = await Tour.find({
        _id: { $nin: existingIds },
        status: 'ACTIVE',
        deleted_at: null,
      })
        .populate('category_id', 'name slug parent_id')
        .sort({ is_hot: -1, created_at: -1 })
        .limit(safeLimit - candidates.length)
        .lean();
      candidates = [...candidates, ...fallback];
    }

    const scored = candidates.map((item) => {
      let score = 0;
      const itemCatId = item.category_id?._id || item.category_id;
      if (currentTour.category_id && itemCatId && String(itemCatId) === String(currentTour.category_id)) {
        score += 5;
      }
      if (currentTour.category && item.category === currentTour.category) {
        score += 3;
      }
      if (currentTour.region && item.region === currentTour.region) {
        score += 2;
      }
      const itemPrice = item.sale_price ?? item.original_price ?? 0;
      if (basePrice > 0 && itemPrice >= minPrice && itemPrice <= maxPrice) {
        score += 2;
      }
      if (item.is_hot) score += 1;
      const priceDiff = Math.abs(itemPrice - basePrice);
      return { item, score, priceDiff };
    });

    scored.sort((a, b) => (b.score - a.score) || (a.priceDiff - b.priceDiff));
    return scored.slice(0, safeLimit).map((entry) => entry.item);
  }

  /**
   * Kiểm tra nhanh 1 Tour đang ACTIVE (giao tiếp chéo từ module wishlist — Phase 9/12).
   */
  async findActiveTourById(tourId) {
    return Tour.findOne({ _id: tourId, status: 'ACTIVE', deleted_at: null }).select('_id');
  }

  /**
   * Lấy thông tin cơ bản (category, title, region) theo danh sách ID tour (dùng cho promotions).
   */
  async getToursBasicByIds(tourIds = []) {
    if (!Array.isArray(tourIds) || tourIds.length === 0) return [];
    return Tour.find({ _id: { $in: tourIds } }).select('category title region').lean();
  }

  /**
   * Tổng hợp danh sách điểm đến đang có trên các Tour ACTIVE (dùng cho module home).
   */
  async getActiveDestinationSummary() {
    const destinationAgg = await Tour.aggregate([
      { $match: { status: 'ACTIVE', deleted_at: null, destination_location: { $nin: [null, ''] } } },
      {
        $group: {
          _id: '$destination_location',
          count: { $sum: 1 },
          categories: { $addToSet: '$category' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return destinationAgg.map((item) => ({
      name: item._id,
      count: item.count,
      categories: (item.categories || []).filter(Boolean),
    }));
  }

  /**
   * [Admin] Lấy danh sách tất cả Tour (mọi trạng thái, có escape regex).
   */
  async getAllTours(queryParams = {}) {
    const { page = 1, limit = 12, category_id, category, region, status, search, sort } = queryParams;
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));

    const filter = { deleted_at: null };
    if (category_id) {
      filter.category_id = category_id;
    } else if (category) {
      try {
        const root = await Category.findOne({
          $or: [{ code: category.toUpperCase() }, { slug: category.toLowerCase() }],
          deleted_at: null,
        });
        if (root) {
          const children = await Category.find({ parent_id: root._id, deleted_at: null }).select('_id');
          const catIds = [root._id, ...children.map((c) => c._id)];
          filter.$or = [{ category_id: { $in: catIds } }, { category: category.toUpperCase() }];
        } else {
          filter.category = category;
        }
      } catch {
        filter.category = category;
      }
    }

    if (region) filter.region = region;
    if (status) filter.status = status;

    const safeSearch = buildMongoRegexFilter(search);
    if (safeSearch) {
      const searchCondition = [
        { title: safeSearch },
        { code: safeSearch },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCondition }];
        delete filter.$or;
      } else {
        filter.$or = searchCondition;
      }
    }

    const sortOption = this._buildSortOption(sort);
    const skip = (safePage - 1) * safeLimit;

    const [tours, total, summaryAgg] = await Promise.all([
      Tour.find(filter)
        .populate('category_id', 'name slug parent_id')
        .sort(sortOption)
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Tour.countDocuments(filter),
      Tour.aggregate([
        { $match: { deleted_at: null } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$status', 'ACTIVE'] }, 1, 0] } },
            draft: { $sum: { $cond: [{ $eq: ['$status', 'DRAFT'] }, 1, 0] } },
            inactive: { $sum: { $cond: [{ $eq: ['$status', 'INACTIVE'] }, 1, 0] } },
            hot: { $sum: { $cond: [{ $eq: ['$is_hot', true] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const rawSummary = summaryAgg[0] || {};
    const summary = {
      total: rawSummary.total || 0,
      active: rawSummary.active || 0,
      draft: rawSummary.draft || 0,
      inactive: rawSummary.inactive || 0,
      hot: rawSummary.hot || 0,
    };

    return {
      tours,
      summary,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit),
      },
    };
  }

  /**
   * [Admin] Lấy chi tiết Tour theo ID (mọi trạng thái).
   */
  async getTourById(tourId) {
    const tour = await Tour.findOne({ _id: tourId, deleted_at: null })
      .populate('category_id', 'name slug parent_id')
      .lean();
    if (!tour) {
      const error = new Error('Tour không tồn tại');
      error.statusCode = 404;
      throw error;
    }
    return tour;
  }

  // ============ PRIVATE HELPERS ============

  async _querySortedByPopularity(filter, page, limit, skip) {
    const allMatched = await Tour.find(filter)
      .populate('category_id', 'name slug parent_id')
      .lean();

    const total = allMatched.length;
    if (total === 0) {
      return this._emptyPaginated(page, limit);
    }

    const matchedIds = allMatched.map((t) => t._id);
    const orderStats = await Order.aggregate([
      {
        $match: {
          order_status: { $in: ['CONFIRMED', 'PAID', 'COMPLETED'] },
          'items.tour_id': { $in: matchedIds },
        },
      },
      { $unwind: '$items' },
      { $match: { 'items.tour_id': { $in: matchedIds } } },
      { $group: { _id: '$items.tour_id', bookings: { $sum: 1 } } },
    ]);

    const bookingMap = new Map(orderStats.map((s) => [String(s._id), s.bookings]));

    allMatched.sort((a, b) => {
      const countDiff = (bookingMap.get(String(b._id)) || 0) - (bookingMap.get(String(a._id)) || 0);
      if (countDiff !== 0) return countDiff;
      const hotDiff = Number(Boolean(b.is_hot)) - Number(Boolean(a.is_hot));
      if (hotDiff !== 0) return hotDiff;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    return {
      tours: allMatched.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async _querySortedByEarliestDeparture(filter, page, limit, skip) {
    const allMatched = await Tour.find(filter)
      .populate('category_id', 'name slug parent_id')
      .lean();

    const total = allMatched.length;
    if (total === 0) {
      return this._emptyPaginated(page, limit);
    }

    const matchedIds = allMatched.map((t) => t._id);
    const nextDeps = await TourDeparture.aggregate([
      {
        $match: {
          product_id: { $in: matchedIds },
          status: 'OPEN',
          deleted_at: null,
          start_datetime: { $gte: new Date() },
        },
      },
      { $group: { _id: '$product_id', earliest: { $min: '$start_datetime' } } },
    ]);

    const depMap = new Map(nextDeps.map((d) => [String(d._id), new Date(d.earliest).getTime()]));

    allMatched.sort((a, b) => {
      const aTime = depMap.get(String(a._id)) ?? Number.MAX_SAFE_INTEGER;
      const bTime = depMap.get(String(b._id)) ?? Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    return {
      tours: allMatched.slice(skip, skip + limit),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  _emptyPaginated(page, limit) {
    return {
      tours: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
    };
  }

  _buildSortOption(sort) {
    const sortMap = {
      price_asc: { sale_price: 1 },
      price_desc: { sale_price: -1 },
      newest: { created_at: -1 },
    };
    return sortMap[sort] || { created_at: -1 };
  }
}

module.exports = new TourQueryService();
