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
  onCancel,
  onConfirm,
  title = 'Xác nhận thao tác',
  description = '',
  message = '',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'danger',
  loading = false,
}) {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.danger;
  const Icon = cfg.Icon;
  const resolvedDescription = description || message;
  const handleClose = onClose || onCancel;

  return (
    <AdminModal
      show={show}
      onClose={handleClose}
      title={title}
      loading={loading}
      size="sm"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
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
        <div className="admin-dialog-description">{resolvedDescription}</div>
      </div>
    </AdminModal>
  );
}

export default ConfirmDialog;
