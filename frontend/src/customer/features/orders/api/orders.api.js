import axiosClient from '../../../shared/lib/api-client';

const ordersApi = {
  getMyOrders: (params = { limit: 50 }) => axiosClient.get('/orders', { params }),
  getOrderDetail: (id) => axiosClient.get(`/orders/${id}`),
  getOrderRefunds: (id) => axiosClient.get(`/orders/${id}/refunds`),
  cancelOrder: (id, payload) => axiosClient.patch(`/orders/${id}/cancel`, payload),
  getMyReviewedKeys: () => axiosClient.get('/reviews/my-reviewed-keys'),
};

export default ordersApi;
