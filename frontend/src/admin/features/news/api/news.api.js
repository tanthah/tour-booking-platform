import axiosAdmin from '../../../shared/lib/api-client';

export const ARTICLE_STATUS_MAP = {
  DRAFT: { label: 'Bản nháp', tone: 'neutral' },
  PENDING_REVIEW: { label: 'Chờ duyệt', tone: 'warning' },
  CHANGES_REQUESTED: { label: 'Cần chỉnh sửa', tone: 'danger' },
  APPROVED: { label: 'Đã phê duyệt', tone: 'info' },
  PUBLISHED: { label: 'Đã xuất bản', tone: 'success' },
  ARCHIVED: { label: 'Lưu trữ', tone: 'neutral' },
};

const newsApi = {
  // ==================== BÀI VIẾT ====================
  getArticles: (params = {}) => axiosAdmin.get('/admin/articles', { params }),

  getArticleById: (id) => axiosAdmin.get(`/admin/articles/${id}`),

  createArticle: (data) => axiosAdmin.post('/admin/articles', data),

  updateArticle: (id, data) => axiosAdmin.put(`/admin/articles/${id}`, data),

  discardDraftVersion: (id) => axiosAdmin.delete(`/admin/articles/${id}/draft`),

  togglePublish: (id, publish) =>
    axiosAdmin.patch(`/admin/articles/${id}/publish`, { publish }),

  deleteArticle: (id) => axiosAdmin.delete(`/admin/articles/${id}`),

  // ==================== QUY TRÌNH DUYỆT BÀI ====================
  getReviewQueue: (params = {}) =>
    axiosAdmin.get('/admin/articles/review-queue', { params }),

  submitForReview: (id) =>
    axiosAdmin.post(`/admin/articles/${id}/submit`),

  approveArticle: (id, comment = '') =>
    axiosAdmin.post(`/admin/articles/${id}/approve`, { comment }),

  requestChanges: (id, comment) =>
    axiosAdmin.post(`/admin/articles/${id}/request-changes`, { comment }),

  publishArticle: (id) =>
    axiosAdmin.post(`/admin/articles/${id}/publish`),

  archiveArticle: (id) =>
    axiosAdmin.post(`/admin/articles/${id}/archive`),

  getReviewHistory: (id) =>
    axiosAdmin.get(`/admin/articles/${id}/history`),

  // ==================== PHÂN CÔNG ====================
  assignArticle: (id, data) =>
    axiosAdmin.post(`/admin/articles/${id}/assign`, data),

  unassignArticle: (id) =>
    axiosAdmin.delete(`/admin/articles/${id}/assign`),

  // ==================== DANH MỤC ====================
  getCategories: (params = {}) =>
    axiosAdmin.get('/admin/article-categories', { params }),

  getActiveCategories: () =>
    axiosAdmin.get('/admin/article-categories/active'),

  createCategory: (data) =>
    axiosAdmin.post('/admin/article-categories', data),

  updateCategory: (id, data) =>
    axiosAdmin.put(`/admin/article-categories/${id}`, data),

  toggleCategoryStatus: (id, is_active) =>
    axiosAdmin.patch(`/admin/article-categories/${id}/status`, { is_active }),

  deleteCategory: (id) =>
    axiosAdmin.delete(`/admin/article-categories/${id}`),

  // ==================== UPLOAD ẢNH ====================
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return axiosAdmin.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      params: { folder: 'articles' },
    });
  },

  // ==================== GỢI Ý TOUR ====================
  getToursForSelect: (search = '') =>
    axiosAdmin.get('/tours/public', { params: { search, limit: 20 } }),
};

export default newsApi;
