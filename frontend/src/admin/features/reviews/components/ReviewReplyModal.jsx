import { Modal, Button, Form, Alert } from 'react-bootstrap';
import { Send } from 'lucide-react';

/**
 * Modal cho phép Admin/Nhân viên gửi hoặc chỉnh sửa phản hồi chính thức cho đánh giá.
 */
const ReviewReplyModal = ({
  review,
  replyContent,
  onReplyContentChange,
  submitting,
  replyError,
  onSubmit,
  onClose,
}) => (
  <Modal show={Boolean(review)} onHide={() => !submitting && onClose()} centered>
    <Modal.Header closeButton>
      <Modal.Title style={{ fontSize: '17px', fontWeight: 700 }}>
        Phản hồi đánh giá khách hàng
      </Modal.Title>
    </Modal.Header>
    <Form onSubmit={onSubmit}>
      <Modal.Body>
        {review && (
          <div className="p-3 rounded bg-light border mb-3 small">
            <div className="fw-bold text-dark mb-1">
              {review.user_id?.full_name || 'Khách hàng'} — {review.rating}★
            </div>
            <div className="text-secondary">{review.comment}</div>
          </div>
        )}

        <Form.Group>
          <Form.Label className="small fw-semibold">Nội dung phản hồi từ TourGo</Form.Label>
          <Form.Control
            as="textarea"
            rows={4}
            maxLength={2000}
            placeholder="Nhập lời cảm ơn hoặc giải đáp góp ý cho khách hàng..."
            value={replyContent}
            onChange={(e) => onReplyContentChange(e.target.value)}
            disabled={submitting}
          />
        </Form.Group>

        {replyError && (
          <Alert variant="danger" className="py-2 mt-2 mb-0 small">
            {replyError}
          </Alert>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button
          type="submit"
          variant="warning"
          size="sm"
          className="text-white fw-semibold d-inline-flex align-items-center gap-1"
          disabled={submitting}
        >
          <Send size={14} />
          {submitting ? 'Đang gửi...' : 'Gửi phản hồi'}
        </Button>
      </Modal.Footer>
    </Form>
  </Modal>
);

export default ReviewReplyModal;
