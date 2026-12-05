import axiosAdmin from '../../../shared/lib/api-client';

const adminToursApi = {
  // Tours
  getTours(params = {}) {
    return axiosAdmin.get('/tours', { params });
  },
  getTourById(id) {
    return axiosAdmin.get(`/tours/${id}`);
  },
  createTour(payload) {
    return axiosAdmin.post('/tours', payload);
  },
  updateTour(id, payload) {
    return axiosAdmin.patch(`/tours/${id}`, payload);
  },
  changeTourStatus(id, status) {
    return axiosAdmin.patch(`/tours/${id}/status`, { status });
  },
  deleteTour(id) {
    return axiosAdmin.delete(`/tours/${id}`);
  },

  // Categories
  getCategories(params = {}) {
    return axiosAdmin.get('/categories', { params });
  },
  getActiveCategories() {
    return axiosAdmin.get('/categories/active');
  },
  getCategoryById(id) {
    return axiosAdmin.get(`/categories/${id}`);
  },
  createCategory(payload) {
    return axiosAdmin.post('/categories', payload);
  },
  updateCategory(id, payload) {
    return axiosAdmin.put(`/categories/${id}`, payload);
  },
  deleteCategory(id) {
    return axiosAdmin.delete(`/categories/${id}`);
  },
};

export default adminToursApi;
