import axiosClient from '../../../shared/lib/api-client';

const bookingApi = {
  getCart: () => axiosClient.get('/cart'),
  createOrder: (payload) => axiosClient.post('/orders', payload),
};

export default bookingApi;
