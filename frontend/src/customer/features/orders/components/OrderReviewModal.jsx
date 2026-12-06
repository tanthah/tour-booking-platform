import { useState, useEffect } from 'react';
import { Modal, Form, Button, Alert } from 'react-bootstrap';
import { Star } from 'lucide-react';
import reviewService from '../../reviews/api/reviews.api';
import ReviewImagePicker from '../../reviews/components/ReviewImagePicker';

const OrderReviewModal = ({ reviewTarget, onClose, onSubmitted }) => {
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (reviewTarget) {
      setReviewRating(5);
      setReviewHover(0);
      setReviewComment('');
      setReviewFiles([]);
      setReviewError('');
    }
  }, [reviewTarget]);

  const handleSubmitOrderReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    const trimmed = reviewComment.trim();
    if (!trimmed) {
      setReviewError('Vui lòng nhập nội dung nhận xét.');
      return;
    }
    if (trimmed.length > 1000) {
      setReviewError('Nội dung nhận xét không được vượt quá 1000 ký tự.');
      return;
    }

    try {
      setSubmittingReview(true);
      setReviewError('');
      await reviewService.createReview({
        tour_id: reviewTarget.tourId,
        order_id: reviewTarget.orderId,
        rating: reviewRating,
        comment: trimmed,
        files: reviewFiles,
      });

      const key = `${reviewTarget.orderId}_${reviewTarget.tourId}`;
      onSubmitted?.(key);
      onClose?.();
    } catch (err) {
      setReviewError(err?.message || 'Không thể gửi đánh giá. Vui lòng thử lại.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <Modal show={Boolean(reviewTarget)} onHide={() => !submittingReview && onClose?.()} centered>
      <Modal.Header closeButton>
        <Modal.Title style={{ fontSize: '17px', fontWeight: 700 }}>
          Đánh giá chuyến đi
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmitOrderReview}>
        <Modal.Body>
          {reviewTarget && (
            <div className="mb-3 p-2 rounded bg-light border" style={{ fontSize: '13px' }}>
              <div className="fw-bold text-dark">{reviewTarget.tourName}</div>
              <div className="text-muted">Mã đơn: {reviewTarget.orderCode}</div>
            </div>
          )}

          <Form.Group className="mb-3">
            <Form.Label style={{ fontSize: '13.5px', fontWeight: 600 }}>Mức độ hài lòng</Form.Label>
            <div className="d-flex align-items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (reviewHover || reviewRating);
                return (
                  <button
                    key={star}
                    type="button"
                    className="btn btn-link p-0 border-0"
                    onClick={() => setReviewRating(star)}
                    onMouseEnter={() => setReviewHover(star)}
                    onMouseLeave={() => setReviewHover(0)}
                    aria-label={`Chọn ${star} sao`}
                  >
                    <Star
                      size={26}
                      style={{
                        fill: active ? '#f59e0b' : 'none',
                        color: active ? '#f59e0b' : '#cbd5e1',
                        cursor: 'pointer',
                      }}
                    />
                  </button>
                );
              })}
              <span className="ms-2 text-muted" style={{ fontSize: '13px' }}>
                ({reviewRating}/5 sao)
              </span>
            </div>
          </Form.Group>

          <Form.Group className="mb-2">
            <Form.Label style={{ fontSize: '13.5px', fontWeight: 600 }}>Nhận xét của bạn</Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              maxLength={1000}
              placeholder="Chia sẻ trải nghiệm thực tế của bạn về hướng dẫn viên, lịch trình, dịch vụ..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              disabled={submittingReview}
            />
            <div className="text-end text-muted mt-1" style={{ fontSize: '12px' }}>
              {reviewComment.length}/1000 ký tự
            </div>
          </Form.Group>

          <ReviewImagePicker
            files={reviewFiles}
            onChange={setReviewFiles}
            disabled={submittingReview}
            onError={(msg) => setReviewError(msg || '')}
          />

          {reviewError && (
            <Alert variant="danger" className="py-2 mt-2 mb-0" style={{ fontSize: '13px' }}>
              {reviewError}
            </Alert>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onClose?.()}
            disabled={submittingReview}
          >
            Đóng
          </Button>
          <Button
            type="submit"
            variant="warning"
            size="sm"
            className="text-white fw-semibold"
            disabled={submittingReview}
          >
            {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default OrderReviewModal;
