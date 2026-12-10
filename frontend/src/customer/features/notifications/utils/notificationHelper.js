import { formatRelativeTime } from '../../../../shared/utils/formatRelativeTime';

export { formatRelativeTime };

/**
 * Cấu hình style, màu sắc và icon theo từng loại sự kiện (Customer)
 */
export const getEventBadge = (eventType) => {
  switch (eventType) {
    case 'ORDER_CREATED':
      return { label: 'Đơn hàng mới', bg: '#fff7ed', color: '#ea580c', borderColor: '#fed7aa', iconName: 'Package' };
    case 'PAYMENT_SUCCESS':
      return { label: 'Thanh toán', bg: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0', iconName: 'CheckCircle2' };
    case 'PAYMENT_REMINDER':
      return { label: 'Nhắc thanh toán', bg: '#fffbeb', color: '#d97706', borderColor: '#fde68a', iconName: 'Clock' };
    case 'ORDER_AUTO_CANCELLED':
      return { label: 'Đơn đã hủy tự động', bg: '#fef2f2', color: '#dc2626', borderColor: '#fecaca', iconName: 'AlertCircle' };
    case 'DEPARTURE_REMINDER':
      return { label: 'Nhắc lịch khởi hành', bg: '#fff7ed', color: '#ea580c', borderColor: '#fed7aa', iconName: 'Calendar' };
    case 'CANCEL_REQUESTED':
      return { label: 'Yêu cầu hủy', bg: '#fefce8', color: '#ca8a04', borderColor: '#fef08a', iconName: 'Clock' };
    case 'CANCEL_APPROVED':
      return { label: 'Hủy được duyệt', bg: '#eff6ff', color: '#2563eb', borderColor: '#bfdbfe', iconName: 'CheckCheck' };
    case 'CANCEL_REJECTED':
      return { label: 'Hủy bị từ chối', bg: '#fef2f2', color: '#dc2626', borderColor: '#fecaca', iconName: 'AlertCircle' };
    case 'REFUND_SUCCESS':
      return { label: 'Hoàn tiền', bg: '#ecfdf5', color: '#059669', borderColor: '#a7f3d0', iconName: 'CreditCard' };
    case 'DEPARTURE_CHANGED':
      return { label: 'Lịch khởi hành', bg: '#fff7ed', color: '#ea580c', borderColor: '#fed7aa', iconName: 'Calendar' };
    case 'DEPARTURE_CANCELLED':
      return { label: 'Chuyến đi bị hủy', bg: '#fef2f2', color: '#dc2626', borderColor: '#fecaca', iconName: 'AlertCircle' };
    case 'MEETING_POINT_CHANGED':
      return { label: 'Điểm tập trung', bg: '#f0f9ff', color: '#0284c7', borderColor: '#bae6fd', iconName: 'MapPin' };
    case 'CARD_PUBLISHED':
      return { label: 'Thiệp kỷ niệm', bg: '#faf5ff', color: '#9333ea', borderColor: '#e9d5ff', iconName: 'Sparkles' };
    case 'NEWS_PUBLISHED':
      return { label: 'Tin tức du lịch', bg: '#ecfeff', color: '#0891b2', borderColor: '#a5f3fc', iconName: 'Newspaper' };
    case 'JOURNEY_UPDATED':
      return { label: 'Hành trình tour', bg: '#eff6ff', color: '#2563eb', borderColor: '#bfdbfe', iconName: 'Compass' };
    default:
      return { label: 'Thông báo', bg: '#f8fafc', color: '#64748b', borderColor: '#e2e8f0', iconName: 'Bell' };
  }
};
