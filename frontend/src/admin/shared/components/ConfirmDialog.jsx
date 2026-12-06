import { AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import AdminModal from './AdminModal';

const VARIANT_CONFIG = {
  danger: { Icon: AlertTriangle, btnClass: 'btn-danger', iconClass: 'admin-dialog-icon--danger' },
  warning: { Icon: AlertTriangle, btnClass: 'btn-primary', iconClass: 'admin-dialog-icon--warning' },
  primary: { Icon: Info, btnClass: 'btn-primary', iconClass: 'admin-dialog-icon--primary' },
  success: { Icon: CheckCircle2, btnClass: 'btn-primary', iconClass: 'admin-dialog-icon--success' },
};

/**
 * ConfirmDialog — Hộp thoại xác nhận chuẩn thay cho `window.confirm`.
 */
function ConfirmDialog({
  show = false,
  onClose,
  onConfirm,
  title = 'Xác nhận thao tác',
  description = '',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  loading = false,
}) {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.danger;
  const Icon = cfg.Icon;

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      title={title}
      loading={loading}
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${cfg.btnClass}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Loader2 size={15} className="spinning" aria-hidden="true" />}
            <span>{confirmText}</span>
          </button>
        </>
      }
    >
      <div className="admin-dialog-body">
        <div className={`admin-dialog-icon ${cfg.iconClass}`} aria-hidden="true">
          <Icon size={20} />
        </div>
        <div className="admin-dialog-description">{description}</div>
      </div>
    </AdminModal>
  );
}

export default ConfirmDialog;
