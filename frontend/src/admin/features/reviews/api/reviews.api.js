import axiosAdmin from '../../../shared/lib/api-client';

const adminReviewsApi = {
  getAdminReviews(params = {}) {
    return axiosAdmin.get('/reviews/admin', { params });
  },

  updateReviewStatus(reviewId, status) {
    return axiosAdmin.patch(`/reviews/admin/${reviewId}/status`, { status });
  },

  replyToReview(reviewId, content) {
    return axiosAdmin.patch(`/reviews/admin/${reviewId}/reply`, { content });
  },

  getFilterTours() {
    return axiosAdmin.get('/tours/public', { params: { limit: 100 } });
  },
};

export default adminReviewsApi;
