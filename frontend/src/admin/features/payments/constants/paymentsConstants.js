export const PAYMENT_TX_STATUS_MAP = {
  pending: { label: 'Đang chờ', tone: 'warning' },
  success: { label: 'Thành công', tone: 'success' },
  failed: { label: 'Thất bại', tone: 'danger' },
  expired: { label: 'Hết hạn', tone: 'neutral' },
  cancelled: { label: 'Đã hủy', tone: 'neutral' },
  refunded: { label: 'Đã hoàn tiền', tone: 'purple' },
};

export const PAYMENT_TYPE_LABEL_MAP = {
  deposit: 'Đặt cọc 30%',
  remaining: 'Thanh toán phần còn lại',
  full: 'Thanh toán toàn bộ',
};
