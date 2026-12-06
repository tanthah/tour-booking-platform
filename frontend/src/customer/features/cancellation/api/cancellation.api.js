import axiosClient from '../../../shared/lib/api-client';

const cancellationApi = {
  /**
   * Gửi yêu cầu hủy đơn hàng theo quy trình 2 bước (Q3)
   */
  requestCancellation: (orderId, payload) =>
    axiosClient.patch(`/orders/${orderId}/cancel`, payload),

  /**
   * Lấy danh sách yêu cầu hủy, ước tính phí & hoàn tiền của 1 đơn hàng
   */
  getOrderCancellations: (orderId) =>
    axiosClient.get(`/orders/${orderId}/cancellations`),

  /**
   * Lấy lịch sử hoàn tiền của 1 đơn hàng
   */
  getOrderRefunds: (orderId) =>
    axiosClient.get(`/orders/${orderId}/refunds`),

  /**
   * Danh sách tất cả yêu cầu hủy tour của tôi
   */
  getMyCancellations: (params) =>
    axiosClient.get('/v1/customer/cancellations', { params }),
};

export default cancellationApi;
