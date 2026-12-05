import axiosClient from '../../../shared/lib/api-client';

/**
 * Service tập trung các API cho Module Đánh giá Tour (Client)
 */
const reviewService = {
  /**
   * Lấy danh sách đánh giá công khai toàn hệ thống (hỗ trợ lọc, tìm kiếm, sắp xếp, phân trang, thống kê)
   */
  async getPublicReviews(params = {}) {
    try {
      const cleanParams = {};
      if (params.page) cleanParams.page = params.page;
      if (params.limit) cleanParams.limit = params.limit;
      if (params.rating) cleanParams.rating = params.rating;
      if (params.tourId) cleanParams.tourId = params.tourId;
      if (params.search && String(params.search).trim()) {
        cleanParams.search = String(params.search).trim().slice(0, 100);
      }
      if (params.sort) cleanParams.sort = params.sort;
      if (params.includeStats) cleanParams.includeStats = 'true';

      return await axiosClient.get('/reviews/public', { params: cleanParams });
    } catch (error) {
      throw new Error(error?.message || 'Không thể tải danh sách đánh giá. Vui lòng thử lại.');
    }
  },

  /**
   * Lấy danh sách đánh giá theo từng Tour
   */
  async getTourReviews(tourId, params = {}) {
    try {
      return await axiosClient.get(`/reviews/tour/${tourId}`, { params });
    } catch (error) {
      throw new Error(error?.message || 'Không thể tải đánh giá của tour.');
    }
  },

  /**
   * Kiểm tra điều kiện đánh giá Tour của người dùng hiện tại
   */
  async checkEligibility(tourId, orderId) {
    try {
      const params = orderId ? { orderId } : {};
      return await axiosClient.get(`/reviews/eligibility/${tourId}`, { params });
    } catch (error) {
      throw new Error(error?.message || 'Không thể kiểm tra điều kiện đánh giá.');
    }
  },

  /**
   * Tải ảnh đánh giá riêng lên thư mục tour-booking/reviews
   */
  async uploadReviewImages({ tour_id, order_id, files = [] }) {
    try {
      const formData = new FormData();
      formData.append('tour_id', tour_id);
      if (order_id) formData.append('order_id', order_id);
      files.forEach((file) => formData.append('images', file));

      return await axiosClient.post('/reviews/upload-images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      });
    } catch (error) {
      throw new Error(error?.message || 'Không thể tải ảnh đánh giá lên hệ thống.');
    }
  },

  /**
   * Gửi đánh giá mới (tự chuyển sang multipart/form-data khi có file ảnh đính kèm)
   */
  async createReview(payload) {
    try {
      const { files = [], ...jsonFields } = payload || {};

      if (Array.isArray(files) && files.length > 0) {
        const formData = new FormData();
        formData.append('tour_id', jsonFields.tour_id);
        if (jsonFields.order_id) formData.append('order_id', jsonFields.order_id);
        formData.append('rating', String(jsonFields.rating));
        formData.append('comment', jsonFields.comment);
        files.forEach((file) => formData.append('images', file));

        return await axiosClient.post('/reviews', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        });
      }

      return await axiosClient.post('/reviews', jsonFields);
    } catch (error) {
      throw new Error(error?.message || 'Không thể gửi đánh giá. Vui lòng thử lại.');
    }
  },
};

export default reviewService;
