import { Modal, Button, Alert } from 'react-bootstrap';
import RefundEstimate from './RefundEstimate';

/**
 * Hộp thoại gửi yêu cầu hủy tour (quy trình 2 bước — Q3, I.6 #6)
 */
const CancelRequestDialog = ({
  show,
  onHide,
  cancelEst,
  cancelReasonInput,
  setCancelReasonInput,
  handleConfirmCancel,
  cancelling,
}) => {
  return (
    <Modal
      show={show}
      onHide={() => !cancelling && onHide?.()}
      centered
      size="md"
      backdrop={cancelling ? 'static' : true}
      keyboard={!cancelling}
      className="customer-root"
    >
      <Modal.Header closeButton={!cancelling}>
        <Modal.Title>
          Gửi yêu cầu hủy tour
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ fontSize: '14px' }}>
        <RefundEstimate estimate={cancelEst} />

        <Alert variant="info" className="py-2 px-3 mb-3" style={{ fontSize: '12.5px' }}>
          Yêu cầu hủy sẽ được nhân viên tiếp nhận kiểm tra và chuyển quản trị viên phê duyệt
          trước khi hủy chỗ và tiến hành hoàn tiền (trong vòng 7 ngày làm việc sau khi duyệt).
        </Alert>

        <div className="mb-2">
          <label className="form-label fw-semibold">Lý do hủy tour (tùy chọn):</label>
          <textarea
            rows={3}
            className="form-control"
            placeholder="Nhập lý do bạn muốn hủy chuyến đi..."
            value={cancelReasonInput}
            onChange={(e) => setCancelReasonInput(e.target.value)}
            maxLength={1000}
          />
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={cancelling}>
          Đóng
        </Button>
        <Button variant="danger" onClick={handleConfirmCancel} disabled={cancelling}>
          {cancelling ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu hủy'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default CancelRequestDialog;
