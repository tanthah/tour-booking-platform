export const ORDER_STATUS_MAP = {
  PENDING_PAYMENT: { tone: 'warning', label: 'Chờ thanh toán' },
  DEPOSIT_CONFIRMED: { tone: 'info', label: 'Đã cọc 30%' },
  CONFIRMED: { tone: 'primary', label: 'Đã xác nhận' },
  AWAITING_STAFF: { tone: 'danger', label: 'Chờ xử lý' },
  COMPLETED: { tone: 'success', label: 'Hoàn thành' },
  CANCELLED: { tone: 'neutral', label: 'Đã hủy' },
};

export const PAYMENT_STATUS_MAP = {
  PENDING: { tone: 'neutral', label: 'Chưa TT' },
  DEPOSIT_PAID: { tone: 'info', label: 'Đã cọc 30%' },
  PAID: { tone: 'success', label: 'Đã TT đủ' },
  FAILED: { tone: 'danger', label: 'Thất bại' },
  REFUNDED: { tone: 'purple', label: 'Hoàn tiền' },
};

export const REFUND_STATUS_MAP = {
  PENDING: { tone: 'warning', label: 'Chờ xử lý' },
  PROCESSING: { tone: 'info', label: 'Đang xử lý' },
  COMPLETED: { tone: 'success', label: 'Hoàn tất' },
  FAILED: { tone: 'danger', label: 'Thất bại' },
};
