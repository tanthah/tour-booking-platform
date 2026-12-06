import axiosAdmin from '../../../shared/lib/api-client';
import adminPaymentsApi from '../../payments/api/payments.api';

const adminOrdersApi = {
  listOrders: (params) => axiosAdmin.get('/orders/admin/list', { params }),
  getOrderDetail: (orderId) => axiosAdmin.get(`/orders/admin/${orderId}`),
  getOrderRefunds: (orderId) => axiosAdmin.get(`/orders/${orderId}/refunds`),
  getOrderLogs: (orderId) => axiosAdmin.get(`/orders/admin/${orderId}/logs`),
  updateOrderStatus: (orderId, payload) => axiosAdmin.patch(`/orders/admin/${orderId}`, payload),
  confirmDeposit: (orderId) => axiosAdmin.patch(`/orders/admin/${orderId}/confirm-deposit`),
  companyCancel: (orderId, payload) => axiosAdmin.patch(`/orders/admin/${orderId}/company-cancel`, payload),
  resolveOverdue: (orderId, payload) => axiosAdmin.patch(`/orders/admin/${orderId}/resolve`, payload),
  addOrderNote: (orderId, payload) => axiosAdmin.post(`/orders/admin/${orderId}/notes`, payload),
  refundAction: (refundId, action, payload) =>
    axiosAdmin.patch(`/orders/admin/refunds/${refundId}/${action}`, payload),
  zaloPayRefund: (refundId, payload) => adminPaymentsApi.processZaloPayRefund(refundId, payload),
};

export default adminOrdersApi;
