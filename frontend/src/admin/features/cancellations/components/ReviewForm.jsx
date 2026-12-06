import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

/**
 * Form Bước 1: Nhân viên có quyền `booking.cancel_review` tiếp nhận & kiểm tra yêu cầu hủy (II.5 #3–4)
 */
export default function ReviewForm({ cancellation, onReviewed }) {
  const { showSuccess, showError } = useAdminFeedback();

  const [reviewNote, setReviewNote] = useState(cancellation?.review_note || '');
  const [recommendedFee, setRecommendedFee] = useState(
    cancellation?.cancel_fee_percent !== undefined ? String(cancellation.cancel_fee_percent) : '',
  );
  const [submitting, setSubmitting] = useState(false);

  if (!cancellation || cancellation.status !== 'PENDING_REVIEW') return null;

  const totalAmount = Number(cancellation.order_total_amount || 0);
  const paidAmount = Number(cancellation.paid_amount || 0);
  const numericFee =
    recommendedFee === '' ? cancellation.cancel_fee_percent : Number(recommendedFee);
  const previewFeeAmt = Math.round(
    (totalAmount * (Number.isNaN(numericFee) ? 0 : numericFee)) / 100,
  );
  const previewRefund = Math.max(0, paidAmount - previewFeeAmt);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminCancellationsApi.reviewCancellation(cancellation._id, {
        review_note: reviewNote.trim(),
        recommended_fee_percent: recommendedFee === '' ? null : Number(recommendedFee),
      });
      showSuccess('Đã hoàn tất kiểm tra và chuyển yêu cầu lên Quản trị viên phê duyệt.');
      if (onReviewed) await onReviewed();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể cập nhật kết quả kiểm tra').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.BOOKING_CANCEL_REVIEW}>
      <form onSubmit={handleSubmit} className="admin-step-card admin-step-card--warning">
        <h3 className="admin-step-title">
          <ClipboardCheck size={17} /> Bước 1: Nhân viên tiếp nhận &amp; kiểm tra
        </h3>
        <p className="admin-step-desc">
          Kiểm tra điều kiện hủy đơn, xác nhận mức phí đề xuất và chuyển hồ sơ sang Bước 2 để Admin
          / Trưởng phòng phê duyệt.
        </p>

        <div className="admin-grid-2" style={{ marginBottom: '12px' }}>
          <div>
            <label className="form-label">Mức phí hủy đề xuất (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              className="form-control"
              value={recommendedFee}
              onChange={(e) => setRecommendedFee(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div className="admin-cell-sub">
              Hoàn dự kiến theo đề xuất:{' '}
              <strong className="admin-text-success" style={{ fontSize: '0.92rem' }}>
                {previewRefund.toLocaleString('vi-VN')} đ
              </strong>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Ghi chú kiểm tra của nhân viên</label>
          <textarea
            rows={3}
            className="form-control"
            placeholder="VD: Đã liên hệ xác nhận với khách, khớp điều kiện hủy theo chính sách..."
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            maxLength={1000}
          />
        </div>

        <button type="submit" className="btn btn-warning" disabled={submitting}>
          {submitting ? 'Đang lưu...' : 'Xác nhận kiểm tra & Chuyển duyệt (Bước 1)'}
        </button>
      </form>
    </Can>
  );
}
