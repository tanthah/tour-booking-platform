export const CANCEL_REQUEST_STATUS_MAP = {
  PENDING_REVIEW: { label: 'Chờ kiểm tra (B1)', tone: 'warning' },
  REVIEWED: { label: 'Chờ duyệt (B2)', tone: 'info' },
  APPROVED: { label: 'Đã duyệt hủy', tone: 'success' },
  REJECTED: { label: 'Đã từ chối', tone: 'danger' },
};

export const REFUND_STATUS_BADGE = {
  PENDING: { label: 'Chờ xử lý', tone: 'warning' },
  PROCESSING: { label: 'Đang hoàn tiền', tone: 'info' },
  COMPLETED: { label: 'Đã hoàn thành', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
};
