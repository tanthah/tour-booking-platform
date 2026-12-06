import axiosAdmin from '../../../shared/lib/api-client';
import adminPaymentsApi from '../../payments/api/payments.api';

const adminCancellationsApi = {
  // Danh sách & chi tiết yêu cầu hủy tour 2 bước
  listCancellations: (params) => axiosAdmin.get('/admin/cancellations', { params }),
  getCancellationDetail: (cancellationId) =>
    axiosAdmin.get(`/admin/cancellations/${cancellationId}`),

  // Bước 1: Nhân viên tiếp nhận & kiểm tra (booking.cancel_review)
  reviewCancellation: (cancellationId, payload) =>
    axiosAdmin.patch(`/admin/cancellations/${cancellationId}/review`, payload),

  // Bước 2: Admin / Trưởng phòng phê duyệt hoặc từ chối (refund.approve)
  approveCancellation: (cancellationId, payload) =>
    axiosAdmin.patch(`/admin/cancellations/${cancellationId}/approve`, payload),
  rejectCancellation: (cancellationId, payload) =>
    axiosAdmin.patch(`/admin/cancellations/${cancellationId}/reject`, payload),

  // Quản lý & xử lý hoàn tiền (refund.view / refund.process)
  listRefunds: (params) => axiosAdmin.get('/admin/cancellations/refunds', { params }),
  processRefund: (refundId) =>
    axiosAdmin.patch(`/admin/cancellations/refunds/${refundId}/process`),
  completeRefund: (refundId, payload) =>
    axiosAdmin.patch(`/admin/cancellations/refunds/${refundId}/complete`, payload),
  failRefund: (refundId, payload) =>
    axiosAdmin.patch(`/admin/cancellations/refunds/${refundId}/fail`, payload),

  // Hoàn tiền tự động qua ZaloPay Gateway
  zaloPayRefund: (refundId, payload = {}) =>
    adminPaymentsApi.processZaloPayRefund(refundId, payload),
};

export default adminCancellationsApi;
