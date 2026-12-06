import axiosClient from '../../../shared/lib/api-client';

const cartApi = {
  getCart() {
    return axiosClient.get('/cart');
  },

  addItem(payload) {
    return axiosClient.post('/cart/items', payload);
  },

  updateItem(itemId, payload) {
    return axiosClient.patch(`/cart/items/${itemId}`, payload);
  },

  removeItem(itemId) {
    return axiosClient.delete(`/cart/items/${itemId}`);
  },

  getTourPublicDepartures(tourId) {
    return axiosClient.get(`/tours/${tourId}/departures/public`);
  },
};

export default cartApi;
