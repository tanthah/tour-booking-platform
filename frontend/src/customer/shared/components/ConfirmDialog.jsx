import { Modal } from 'react-bootstrap';
import { AlertTriangle, Info, Loader2 } from 'lucide-react';

const VARIANT_CONFIG = {
  danger: { Icon: AlertTriangle, btnClass: 'btn-danger', iconClass: 'cust-dialog-icon--danger' },
  warning: { Icon: AlertTriangle, btnClass: 'btn-primary', iconClass: 'cust-dialog-icon--warning' },
  primary: { Icon: Info, btnClass: 'btn-primary', iconClass: 'cust-dialog-icon--primary' },
};

/**
 * ConfirmDialog — Hộp thoại xác nhận chuẩn thay cho window.confirm trên phân hệ Customer.
 * Gắn className="customer-root" để giữ đầy đủ token & override Bootstrap khi render qua portal.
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

  const handleHide = () => {
    if (loading) return;
    onClose?.();
  };

  return (
    <Modal
      show={show}
      onHide={handleHide}
      centered
      backdrop={loading ? 'static' : true}
      keyboard={!loading}
      className="customer-root"
    >
      <Modal.Header closeButton={!loading}>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <div className="cust-dialog-body">
          <div className={`cust-dialog-icon ${cfg.iconClass}`} aria-hidden="true">
            <Icon size={20} />
          </div>
          <div className="cust-dialog-desc">{description}</div>
        </div>
      </Modal.Body>

      <Modal.Footer>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleHide}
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
          {loading && <Loader2 size={15} aria-hidden="true" />}
          <span>{confirmText}</span>
        </button>
      </Modal.Footer>
    </Modal>
  );
}

export default ConfirmDialog;
