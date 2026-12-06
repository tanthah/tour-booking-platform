import { Form } from 'react-bootstrap';
import { Send } from 'lucide-react';
import { AdminModal, GlobalAlert } from '../../../shared/components';

/**
 * ReviewReplyModal — Modal gửi hoặc chỉnh sửa phản hồi chính thức cho đánh giá.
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
  <AdminModal
    show={Boolean(review)}
    onClose={onClose}
    title="Phản hồi đánh giá khách hàng"
    loading={submitting}
    footer={
      <>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={submitting}
        >
          Hủy
        </button>
        <button
          type="submit"
          form="review-reply-form"
          className="btn btn-primary"
          disabled={submitting}
        >
          <Send size={14} aria-hidden="true" />
          <span>{submitting ? 'Đang gửi...' : 'Gửi phản hồi'}</span>
        </button>
      </>
    }
  >
    <Form id="review-reply-form" onSubmit={onSubmit}>
      {review && (
        <div className="admin-estimate-box mb-3">
          <div className="admin-cell-strong mb-1">
            {review.user_id?.full_name || 'Khách hàng'} — {review.rating}/5 sao
          </div>
          <div className="admin-cell-sub">{review.comment}</div>
        </div>
      )}

      {replyError && <GlobalAlert variant="danger" message={replyError} />}

      <Form.Group>
        <Form.Label className="fw-semibold">Nội dung phản hồi từ TourGo</Form.Label>
        <Form.Control
          as="textarea"
          rows={4}
          maxLength={2000}
          placeholder="Nhập lời cảm ơn hoặc giải đáp góp ý cho khách hàng..."
          value={replyContent}
          onChange={(e) => onReplyContentChange(e.target.value)}
          disabled={submitting}
          autoFocus
        />
      </Form.Group>
    </Form>
  </AdminModal>
);

export default ReviewReplyModal;
