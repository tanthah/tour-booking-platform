import { Send, AlertTriangle, Loader2 } from 'lucide-react';
import { AdminModal } from '../../../shared/components';

export default function CampaignConfirmModal({
  show,
  onClose,
  onConfirm,
  loading,
  title,
  subject,
  sourceType,
  selectionMode = 'all',
  recipientTotal,
  quota,
  hasBulkPermission,
}) {
  const bulkThreshold = quota?.bulkRequiresPermissionAbove ?? 50;
  const needsBulkPermission = recipientTotal > bulkThreshold && !hasBulkPermission;
  const willPauseOnQuota = quota && recipientTotal > quota.remainingBulk;

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      loading={loading}
      title="Xác nhận gửi chiến dịch Email"
      subtitle="Kiểm tra kỹ thông tin trước khi đưa chiến dịch vào hàng đợi gửi nền."
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={loading || needsBulkPermission || recipientTotal <= 0}
          >
            {loading ? <Loader2 size={15} className="spinning" /> : <Send size={15} />}
            <span>{loading ? 'Đang đưa vào hàng đợi...' : 'Xác nhận gửi'}</span>
          </button>
        </>
      }
    >
      <div className="admin-stack-md">
        <div className="admin-subcard admin-stack-sm" style={{ fontSize: '0.875rem' }}>
          <div>
            <span className="admin-cell-sub">Tên chiến dịch: </span>
            <strong>{title}</strong>
          </div>
          <div>
            <span className="admin-cell-sub">Tiêu đề email: </span>
            <strong>{subject}</strong>
          </div>
          <div>
            <span className="admin-cell-sub">Nguồn người nhận: </span>
            <strong>
              {sourceType === 'departure_filter'
                ? 'Khách theo Tour / Đợt khởi hành'
                : sourceType === 'newsletter_subscribers'
                  ? selectionMode === 'selected'
                    ? 'Khách đăng ký nhận tin (đã chọn thủ công)'
                    : 'Khách đăng ký nhận tin (tất cả đang hoạt động)'
                  : 'Danh sách email nhập thủ công'}
            </strong>
          </div>
          <div className="admin-tabular-nums">
            <span className="admin-cell-sub">Số người nhận dự kiến: </span>
            <strong>{recipientTotal} email</strong>
          </div>
          {quota && (
            <div className="admin-tabular-nums">
              <span className="admin-cell-sub">Hạn mức chiến dịch còn lại hôm nay: </span>
              <strong>
                {quota.remainingBulk} / {quota.bulkDailyCap}
              </strong>
            </div>
          )}
        </div>

        {needsBulkPermission && (
          <div className="admin-danger-box admin-row-gap-sm" style={{ fontSize: '0.85rem' }}>
            <AlertTriangle size={16} />
            <span>
              Chiến dịch vượt ngưỡng <strong>{bulkThreshold}</strong> người nhận yêu cầu quyền gửi
              hàng loạt (<code>email.send_bulk</code>). Vui lòng giảm số lượng người nhận hoặc liên
              hệ Quản trị viên.
            </span>
          </div>
        )}

        {willPauseOnQuota && !needsBulkPermission && (
          <div className="admin-warning-box admin-row-gap-sm" style={{ fontSize: '0.85rem' }}>
            <AlertTriangle size={16} />
            <span>
              Số người nhận ({recipientTotal}) lớn hơn hạn mức chiến dịch còn lại hôm nay (
              {quota.remainingBulk}). Hệ thống sẽ gửi tối đa {quota.remainingBulk} email hôm nay rồi
              tự động tạm dừng (PAUSED_QUOTA) để bảo vệ hạn mức OTP/đơn hàng.
            </span>
          </div>
        )}
      </div>
    </AdminModal>
  );
}
