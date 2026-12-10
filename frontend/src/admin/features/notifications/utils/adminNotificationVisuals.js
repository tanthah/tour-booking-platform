import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';

/**
 * Nguồn ánh xạ icon + biến thể màu thống nhất cho Toast và Bell của phân hệ Admin.
 * Nhận `(eventType, metadata)` để phân biệt kết quả duyệt / từ chối / chiến dịch email.
 */
export function getAdminNotificationVisual(eventType, metadata = {}) {
  const result = String(metadata?.result || metadata?.status || '').toUpperCase();

  switch (eventType) {
    case 'ADMIN_NEW_ORDER':
      return {
        Icon: Package,
        variant: 'accent',
        tone: 'accent',
        badgeLabel: 'Đơn hàng mới',
      };
    case 'ADMIN_CANCEL_REQUEST':
    case 'ADMIN_CANCEL_PENDING_APPROVAL':
      return {
        Icon: AlertTriangle,
        variant: 'warning',
        tone: 'warning',
        badgeLabel: 'Yêu cầu hủy tour',
      };
    case 'ADMIN_ORDER_OVERDUE':
      return {
        Icon: Clock,
        variant: 'warning',
        tone: 'warning',
        badgeLabel: 'Đơn quá hạn',
      };
    case 'ADMIN_DEPARTURE_ALERT':
      return {
        Icon: AlertTriangle,
        variant: 'warning',
        tone: 'warning',
        badgeLabel: 'Cảnh báo khởi hành',
      };
    case 'ADMIN_REFUND_FAILED':
      return {
        Icon: AlertCircle,
        variant: 'danger',
        tone: 'danger',
        badgeLabel: 'Hoàn tiền thất bại',
      };
    case 'ADMIN_PERMISSION_CHANGED':
      return {
        Icon: ShieldCheck,
        variant: 'warning',
        tone: 'warning',
        badgeLabel: 'Thay đổi phân quyền',
      };
    case 'ADMIN_ARTICLE_REVIEW':
      return {
        Icon: FileText,
        variant: 'info',
        tone: 'info',
        badgeLabel: 'Duyệt bài viết',
      };
    case 'ADMIN_ARTICLE_RESULT': {
      const isPositive = ['APPROVED', 'PUBLISHED'].includes(result);
      const isNegative = ['CHANGES_REQUESTED', 'REJECTED'].includes(result);
      return {
        Icon: isPositive ? CheckCircle2 : FileText,
        variant: isPositive ? 'success' : isNegative ? 'warning' : 'info',
        tone: isPositive ? 'success' : isNegative ? 'warning' : 'info',
        badgeLabel: 'Kết quả duyệt bài',
      };
    }
    case 'ADMIN_CARD_REVIEW':
      return {
        Icon: Sparkles,
        variant: 'info',
        tone: 'purple',
        badgeLabel: 'Duyệt thiệp kỷ niệm',
      };
    case 'ADMIN_CARD_RESULT': {
      const isPositive = ['APPROVED', 'PUBLISHED'].includes(result);
      const isRevoked = result === 'REVOKED';
      const isRevision = result === 'REVISION_REQUESTED';
      return {
        Icon: isPositive ? CheckCircle2 : Sparkles,
        variant: isPositive ? 'success' : isRevoked ? 'danger' : isRevision ? 'warning' : 'info',
        tone: isPositive ? 'success' : isRevoked ? 'danger' : isRevision ? 'warning' : 'purple',
        badgeLabel: 'Kết quả thiệp kỷ niệm',
      };
    }
    case 'ADMIN_NEW_EMPLOYEE':
      return {
        Icon: UserPlus,
        variant: 'info',
        tone: 'success',
        badgeLabel: 'Nhân sự mới',
      };
    case 'ADMIN_NEW_CONTACT':
      return {
        Icon: MessageSquare,
        variant: 'info',
        tone: 'info',
        badgeLabel: 'Liên hệ hỗ trợ mới',
      };
    case 'ADMIN_EMAIL_CAMPAIGN_RESULT': {
      const isFailed = result === 'FAILED';
      const isPartial = ['PARTIAL_FAILED', 'PAUSED_QUOTA', 'CANCELLED'].includes(result);
      return {
        Icon: Mail,
        variant: isFailed ? 'danger' : isPartial ? 'warning' : 'success',
        tone: isFailed ? 'danger' : isPartial ? 'warning' : 'success',
        badgeLabel: 'Chiến dịch Email',
      };
    }
    default:
      return {
        Icon: Bell,
        variant: 'info',
        tone: 'info',
        badgeLabel: 'Thông báo mới',
      };
  }
}

export default getAdminNotificationVisual;
