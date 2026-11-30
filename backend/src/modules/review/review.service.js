const Review = require('./review.model');
const Order = require('../order/order.model');
const mongoose = require('mongoose');

class ReviewService {
  /**
   * Lấy danh sách đánh giá của 1 Tour (Public) kèm thống kê rating
   */
  async getReviewsByTour(tourId, queryParams = {}) {
    const { page = 1, limit = 10, rating } = queryParams;

    const filter = {
      tour_id: new mongoose.Types.ObjectId(tourId),
      status: 'approved',
      deleted_at: null,
    };

    if (rating) {
      filter.rating = Number(rating);
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [reviews, total, stats] = await Promise.all([
      Review.find(filter)
        .populate('user_id', 'full_name avatar email')
        .populate('reply.replied_by', 'full_name')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(filter),
      this.getReviewStats(tourId),
    ]);

    return {
      reviews,
      stats,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)) || 1,
      },
    };
  }

  /**
   * Thống kê đánh giá của 1 Tour (điểm trung bình, phân bố sao)
   */
  async getReviewStats(tourId) {
    const objectId = new mongoose.Types.ObjectId(tourId);

    const aggregateResult = await Review.aggregate([
      {
        $match: {
          tour_id: objectId,
          status: 'approved',
          deleted_at: null,
        },
      },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
    ]);

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let totalReviews = 0;
    let totalScore = 0;

    aggregateResult.forEach((item) => {
      if (item._id >= 1 && item._id <= 5) {
        distribution[item._id] = item.count;
        totalReviews += item.count;
        totalScore += item._id * item.count;
      }
    });

    const averageRating = totalReviews > 0 ? Number((totalScore / totalReviews).toFixed(1)) : 0;

    return {
      averageRating,
      totalReviews,
      distribution,
    };
  }

  /**
   * Kiểm tra điều kiện đánh giá Tour của User (phải có đơn COMPLETED và chưa đánh giá đơn đó)
   */
  async checkReviewEligibility(userId, tourId, orderId = null) {
    const tourObjectId = new mongoose.Types.ObjectId(tourId);
    const orderFilter = {
      user_id: userId,
      order_status: 'COMPLETED',
      'items.tour_id': tourObjectId,
    };

    if (orderId) {
      orderFilter._id = new mongoose.Types.ObjectId(orderId);
    }

    const completedOrders = await Order.find(orderFilter)
      .select('_id order_code created_at')
      .sort({ created_at: -1 })
      .lean();

    if (!completedOrders.length) {
      return {
        canReview: false,
        reason: 'NO_COMPLETED_ORDER',
        message: 'Chỉ khách hàng đã đặt và hoàn thành tour này mới có thể gửi đánh giá.',
      };
    }

    const existingReviews = await Review.find({
      user_id: userId,
      tour_id: tourObjectId,
      deleted_at: null,
    })
      .select('order_id')
      .lean();

    const reviewedOrderIds = new Set(
      existingReviews.filter((r) => r.order_id).map((r) => String(r.order_id))
    );

    const eligibleOrder = completedOrders.find((ord) => !reviewedOrderIds.has(String(ord._id)));

    if (!eligibleOrder) {
      return {
        canReview: false,
        reason: 'ALREADY_REVIEWED',
        message: 'Bạn đã đánh giá chuyến đi này rồi. Cảm ơn bạn đã chia sẻ!',
      };
    }

    return {
      canReview: true,
      eligibleOrderId: eligibleOrder._id,
      orderCode: eligibleOrder.order_code,
    };
  }

  /**
   * Lấy danh sách cặp (order_id, tour_id) mà user đã đánh giá
   */
  async getMyReviewedKeys(userId) {
    const reviews = await Review.find({
      user_id: userId,
      deleted_at: null,
      order_id: { $ne: null },
    })
      .select('order_id tour_id')
      .lean();

    return reviews.map((r) => `${r.order_id}_${r.tour_id}`);
  }

  /**
   * Tạo đánh giá mới cho Tour (User đăng nhập & đã hoàn thành tour)
   */
  async createReview(userId, data) {
    const { tour_id, order_id, rating, comment, images = [] } = data;

    const eligibility = await this.checkReviewEligibility(userId, tour_id, order_id || null);
    if (!eligibility.canReview) {
      const error = new Error(eligibility.message);
      error.statusCode = eligibility.reason === 'ALREADY_REVIEWED' ? 400 : 403;
      throw error;
    }

    const review = await Review.create({
      tour_id,
      user_id: userId,
      order_id: eligibility.eligibleOrderId,
      rating,
      comment: comment || '',
      images,
      status: 'approved',
    });

    return review;
  }

  /**
   * Lấy danh sách đánh giá mới nhất đã duyệt (Public cho Trang chủ)
   */
  async getLatestPublicReviews(limit = 3) {
    const safeLimit = Math.min(12, Math.max(1, Number(limit) || 3));
    const reviews = await Review.find({
      status: 'approved',
      deleted_at: null,
    })
      .populate('user_id', 'full_name avatar_url')
      .populate('tour_id', 'title destination_location')
      .sort({ created_at: -1 })
      .limit(safeLimit)
      .lean();

    return reviews;
  }

  /**
   * [Admin] Lấy danh sách tất cả đánh giá kèm bộ lọc & thống kê trạng thái
   */
  async getAdminReviews(queryParams = {}) {
    const { page = 1, limit = 15, tourId, rating, status, search } = queryParams;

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
    if (search && search.trim()) {
      filter.comment = { $regex: search.trim(), $options: 'i' };
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [reviews, total, statusCounts] = await Promise.all([
      Review.find(filter)
        .populate('user_id', 'full_name email phone')
        .populate('tour_id', 'title code destination_location')
        .populate('order_id', 'order_code')
        .populate('reply.replied_by', 'full_name')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),
      Review.countDocuments(filter),
      Review.aggregate([
        { $match: { deleted_at: null } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = { total: 0, approved: 0, pending: 0, rejected: 0 };
    statusCounts.forEach((item) => {
      if (item._id in summary) {
        summary[item._id] = item.count;
      }
      summary.total += item.count;
    });

    return {
      reviews,
      summary,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)) || 1,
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

module.exports = new ReviewService();

