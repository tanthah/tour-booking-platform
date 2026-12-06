const Review = require('../models/review.model');
const Order = require('../../bookings/models/order.model');
const mongoose = require('mongoose');
const { uploadToCloudinary } = require('../../../infrastructure/storage/upload.middleware');
const { CLOUDINARY_FOLDERS } = require('../../../config/cloudinary.config');
const { deleteImages, extractPublicIdFromUrl } = require('../../../infrastructure/storage/cloudinary.service');
const { shortenDisplayName, buildRatingStats } = require('./review.helper');

const MAX_REVIEW_IMAGES = 5;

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
   * Upload danh sách file buffer lên thư mục tour-booking/reviews (có dọn dẹp nếu lỗi giữa chừng)
   */
  async uploadFilesToReviewFolder(files = []) {
    const settled = await Promise.allSettled(
      files.map((file) => uploadToCloudinary(file.buffer, CLOUDINARY_FOLDERS.REVIEWS))
    );

    const succeeded = settled.filter((item) => item.status === 'fulfilled').map((item) => item.value);
    const failed = settled.find((item) => item.status === 'rejected');

    if (failed) {
      if (succeeded.length > 0) {
        await deleteImages(succeeded.map((r) => r.public_id));
      }
      const error = new Error('Không thể tải ảnh đánh giá lên hệ thống. Vui lòng thử lại.');
      error.statusCode = 502;
      throw error;
    }

    return succeeded.map((res) => ({
      url: res.secure_url,
      public_id: res.public_id,
    }));
  }

  /**
   * API riêng tải ảnh đánh giá cho khách đủ điều kiện (lưu vào tour-booking/reviews)
   */
  async uploadReviewImages(userId, data = {}, files = []) {
    if (!Array.isArray(files) || files.length === 0) {
      const error = new Error('Vui lòng chọn ít nhất 1 ảnh để tải lên');
      error.statusCode = 400;
      throw error;
    }
    if (files.length > MAX_REVIEW_IMAGES) {
      const error = new Error(`Tối đa ${MAX_REVIEW_IMAGES} ảnh cho mỗi đánh giá`);
      error.statusCode = 400;
      throw error;
    }

    const eligibility = await this.checkReviewEligibility(userId, data.tour_id, data.order_id || null);
    if (!eligibility.canReview) {
      const error = new Error(eligibility.message);
      error.statusCode = eligibility.reason === 'ALREADY_REVIEWED' ? 400 : 403;
      throw error;
    }

    return this.uploadFilesToReviewFolder(files);
  }

  /**
   * Tạo đánh giá mới cho Tour (hỗ trợ tải ảnh trực tiếp vào tour-booking/reviews & tự rollback nếu lỗi)
   */
  async createReview(userId, data, files = []) {
    const { tour_id, order_id, rating, comment } = data;
    const rawImages = Array.isArray(data.images) ? data.images.filter(Boolean) : [];
    const safeFiles = Array.isArray(files) ? files : [];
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

    if (rawImages.length + safeFiles.length > MAX_REVIEW_IMAGES) {
      const error = new Error(`Tối đa ${MAX_REVIEW_IMAGES} ảnh cho mỗi đánh giá`);
      error.statusCode = 400;
      throw error;
    }

    const eligibility = await this.checkReviewEligibility(userId, tour_id, order_id || null);
    if (!eligibility.canReview) {
      const error = new Error(eligibility.message);
      error.statusCode = eligibility.reason === 'ALREADY_REVIEWED' ? 400 : 403;
      throw error;
    }

    const uploadedItems = safeFiles.length > 0 ? await this.uploadFilesToReviewFolder(safeFiles) : [];
    const finalUrls = [...rawImages, ...uploadedItems.map((item) => item.url)];
    const finalPublicIds = finalUrls.map((url, idx) => {
      if (idx >= rawImages.length) {
        return uploadedItems[idx - rawImages.length]?.public_id || '';
      }
      return extractPublicIdFromUrl(url) || '';
    });

    try {
      const review = await Review.create({
        tour_id,
        user_id: userId,
        order_id: eligibility.eligibleOrderId,
        rating: Number(rating),
        comment: trimmedComment,
        images: finalUrls,
        images_public_ids: finalPublicIds,
        status: 'approved',
      });

      return review;
    } catch (err) {
      if (uploadedItems.length > 0) {
        await deleteImages(uploadedItems.map((item) => item.public_id));
      }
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
