import axiosClient from '../../../shared/lib/api-client';

const toursApi = {
  getPublishedTours(params = {}) {
    return axiosClient.get('/tours/public', { params });
  },

  getPublishedTourDetail(id) {
    return axiosClient.get(`/tours/public/${id}`);
  },

  getSimilarTours(id, limit = 4) {
    return axiosClient.get(`/tours/public/${id}/similar`, { params: { limit } });
  },

  getPublicDepartures(id) {
    return axiosClient.get(`/tours/${id}/departures/public`);
  },

  addToCart(payload) {
    return axiosClient.post('/cart/items', payload);
  },
};

export default toursApi;
