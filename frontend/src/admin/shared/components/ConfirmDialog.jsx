import { Fragment } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import AdminModal from './AdminModal';

const VARIANT_CONFIG = {
  danger: {
    Icon: AlertTriangle,
    btnClass: 'btn-danger',
    tone: 'danger',
    iconClass: 'admin-dialog-icon--danger',
  },
  warning: {
    Icon: AlertTriangle,
    btnClass: 'btn-primary',
    tone: 'warning',
    iconClass: 'admin-dialog-icon--warning',
  },
  primary: {
    Icon: Info,
    btnClass: 'btn-primary',
    tone: 'primary',
    iconClass: 'admin-dialog-icon--primary',
  },
  success: {
    Icon: CheckCircle2,
    btnClass: 'btn-primary',
    tone: 'success',
    iconClass: 'admin-dialog-icon--success',
  },
};

const HIGHLIGHT_TOKEN_REGEX = /(\d+(?:[.,]\d+)*\s*(?:%|đ|VNĐ|VND))/gi;

function renderHighlightedDescription(text) {
  if (typeof text !== 'string' || !text) return text;
  const parts = text.split(HIGHLIGHT_TOKEN_REGEX);
  if (parts.length === 1) return text;

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong key={idx} className="admin-dialog-highlight">
        {part}
      </strong>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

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
      title={
        <span className="admin-confirm-header-title">
          <span
            className={`admin-confirm-header-icon ${cfg.iconClass}`}
            aria-hidden="true"
          >
            <Icon size={20} strokeWidth={2.2} />
          </span>
          <span>{title}</span>
        </span>
      }
      loading={loading}
      className={`admin-confirm-modal admin-confirm-modal--${cfg.tone}`}
      dialogClassName="admin-confirm-modal-dialog"
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary admin-confirm-cancel-btn"
            onClick={handleClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${cfg.btnClass} admin-confirm-submit-btn`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Loader2 size={15} className="spinning" aria-hidden="true" />}
            <span>{confirmText}</span>
          </button>
        </>
      }
    >
      <div className={`admin-dialog-body admin-dialog-body--${cfg.tone}`}>
        <div className={`admin-dialog-callout-icon admin-dialog-callout-icon--${cfg.tone}`} aria-hidden="true">
          <span className="admin-dialog-icon-badge">
            <svg
              className="admin-dialog-icon-rays"
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M11 2L9.5 5.2M6.2 2.5L6.8 5.4M2.2 6.8L5.2 7.8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <Icon size={30} strokeWidth={2} />
          </span>
        </div>
        <div className="admin-dialog-description">
          {renderHighlightedDescription(resolvedDescription)}
        </div>
      </div>
    </AdminModal>
  );
}

export default ConfirmDialog;
