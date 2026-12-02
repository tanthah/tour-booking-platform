const Review = require('./review.model');
const Order = require('../order/order.model');
const mongoose = require('mongoose');
const { shortenDisplayName, buildRatingStats } = require('./review.helper');

class ReviewService {
  /**
   * Lấy danh sách đánh giá của 1 Tour (Public) kèm thống kê rating
   */
  async getReviewsByTour(tourId, queryParams = {}) {
    const safePage = Math.max(1, Number(queryParams.page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(queryParams.limit) || 10));
    const { rating } = queryParams;

    const filter = {
      tour_id: new mongoose.Types.ObjectId(tourId),
      status: 'approved',
      deleted_at: null,
    };

    if (rating) {
      filter.rating = Number(rating);
    }

    const skip = (safePage - 1) * safeLimit;

    const [rawReviews, total, stats] = await Promise.all([
      Review.find(filter)
        .populate('user_id', 'full_name avatar_url')
        .populate('reply.replied_by', 'full_name')
        .sort({ created_at: -1, _id: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Review.countDocuments(filter),
      this.getReviewStats(tourId),
    ]);

    const reviews = rawReviews.map((rev) => ({
      ...rev,
      user_id: rev.user_id
        ? {
            _id: rev.user_id._id,
            full_name: shortenDisplayName(rev.user_id.full_name),
            avatar_url: rev.user_id.avatar_url || null,
          }
        : null,
    }));

    const totalPages = total > 0 ? Math.ceil(total / safeLimit) : 0;

    return {
      reviews,
      stats,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: totalPages || 1,
        hasNextPage: safePage < totalPages,
        hasPrevPage: safePage > 1 && totalPages > 0,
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

    return buildRatingStats(aggregateResult);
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

    // DEC-11: Tính cả bản ghi đã xóa mềm để không cho đánh giá lại cùng đơn/tour
    const existingReviews = await Review.find({
      user_id: userId,
      tour_id: tourObjectId,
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
   * Lấy danh sách cặp (order_id, tour_id) mà user đã đánh giá (gồm cả xóa mềm theo DEC-11)
   */
  async getMyReviewedKeys(userId) {
    const reviews = await Review.find({
      user_id: userId,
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
    const trimmedComment = typeof comment === 'string' ? comment.trim() : '';

    if (!trimmedComment) {
      const error = new Error('Nội dung đánh giá không được để trống');
      error.statusCode = 400;
      throw error;
    }

    if (trimmedComment.length > 1000) {
      const error = new Error('Nội dung đánh giá không quá 1000 ký tự');
      error.statusCode = 400;
      throw error;
    }

    const eligibility = await this.checkReviewEligibility(userId, tour_id, order_id || null);
    if (!eligibility.canReview) {
      const error = new Error(eligibility.message);
      error.statusCode = eligibility.reason === 'ALREADY_REVIEWED' ? 400 : 403;
      throw error;
    }

    try {
      const review = await Review.create({
        tour_id,
        user_id: userId,
        order_id: eligibility.eligibleOrderId,
        rating,
        comment: trimmedComment,
        images,
        status: 'approved',
      });

      return review;
    } catch (err) {
      if (err && err.code === 11000) {
        const dupError = new Error('Bạn đã đánh giá chuyến đi này rồi. Cảm ơn bạn đã chia sẻ!');
        dupError.statusCode = 400;
        throw dupError;
      }
      throw err;
    }
  }
}

module.exports = new ReviewService();

