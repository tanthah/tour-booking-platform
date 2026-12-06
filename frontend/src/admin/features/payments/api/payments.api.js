import axiosAdmin from '../../../shared/lib/api-client';

const adminPaymentsApi = {
  /**
   * Danh sách giao dịch thanh toán ZaloPay kèm bộ lọc & KPI tổng quan
   */
  listPayments: (params) => axiosAdmin.get('/admin/payments', { params }),

  /**
   * Chi tiết 1 giao dịch thanh toán
   */
  getPaymentDetail: (paymentId) => axiosAdmin.get(`/admin/payments/${paymentId}`),

  /**
   * Chủ động đồng bộ trạng thái giao dịch từ ZaloPay Query API
   */
  syncPaymentStatus: (paymentId) => axiosAdmin.post(`/admin/payments/${paymentId}/sync`),

  /**
   * Phê duyệt & thực thi hoàn tiền qua cổng ZaloPay API
   */
  processZaloPayRefund: (cancellationId, payload = {}) =>
    axiosAdmin.post(`/payments/admin/refunds/${cancellationId}`, payload),
};

export default adminPaymentsApi;
