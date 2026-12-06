import { Modal } from 'react-bootstrap';

/**
 * AdminModal — Bọc `Modal` của react-bootstrap (sẵn ESC, focus trap, backdrop).
 * Tự gắn `className="admin-root"` để nhận đầy đủ token/style khi render qua portal ra document.body.
 */
function AdminModal({
  show = false,
  onClose,
  title,
  subtitle = '',
  size,
  centered = true,
  scrollable = true,
  loading = false,
  footer = null,
  className = '',
  dialogClassName = '',
  children,
}) {
  const handleHide = () => {
    if (loading) return;
    onClose?.();
  };

  return (
    <Modal
      show={show}
      onHide={handleHide}
      size={size}
      centered={centered}
      scrollable={scrollable}
      backdrop={loading ? 'static' : true}
      keyboard={!loading}
      className={`admin-root admin-modal ${className}`.trim()}
      dialogClassName={`admin-modal-dialog ${dialogClassName}`.trim()}
    >
      {(title || subtitle) && (
        <Modal.Header closeButton={!loading} className="admin-modal-header">
          <div className="admin-modal-heading">
            {title && <Modal.Title className="admin-modal-title">{title}</Modal.Title>}
            {subtitle && <div className="admin-modal-subtitle">{subtitle}</div>}
          </div>
        </Modal.Header>
      )}

      <Modal.Body className="admin-modal-body">{children}</Modal.Body>

      {footer && <Modal.Footer className="admin-modal-footer">{footer}</Modal.Footer>}
    </Modal>
  );
}

export default AdminModal;
