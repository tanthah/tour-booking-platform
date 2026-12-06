import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';

/**
 * Form Bước 1: Nhân viên có quyền `booking.cancel_review` tiếp nhận & kiểm tra yêu cầu hủy (II.5 #3–4)
 */
export default function ReviewForm({ cancellation, onReviewed }) {
  const [reviewNote, setReviewNote] = useState(cancellation?.review_note || '');
  const [recommendedFee, setRecommendedFee] = useState(
    cancellation?.cancel_fee_percent !== undefined ? String(cancellation.cancel_fee_percent) : ''
  );
  const [submitting, setSubmitting] = useState(false);

  if (!cancellation || cancellation.status !== 'PENDING_REVIEW') return null;

  const totalAmount = Number(cancellation.order_total_amount || 0);
  const paidAmount = Number(cancellation.paid_amount || 0);
  const numericFee = recommendedFee === '' ? cancellation.cancel_fee_percent : Number(recommendedFee);
  const previewFeeAmt = Math.round((totalAmount * (Number.isNaN(numericFee) ? 0 : numericFee)) / 100);
  const previewRefund = Math.max(0, paidAmount - previewFeeAmt);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminCancellationsApi.reviewCancellation(cancellation._id, {
        review_note: reviewNote.trim(),
        recommended_fee_percent: recommendedFee === '' ? null : Number(recommendedFee),
      });
      window.alert('Đã hoàn tất kiểm tra và chuyển yêu cầu lên Quản trị viên phê duyệt.');
      if (onReviewed) await onReviewed();
    } catch (err) {
      window.alert(err?.message || 'Không thể cập nhật kết quả kiểm tra');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.BOOKING_CANCEL_REVIEW}>
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#fffbeb',
          borderRadius: '12px',
          border: '1px solid #fde68a',
          padding: '20px',
        }}
      >
        <h3
          style={{
            margin: '0 0 8px 0',
            fontSize: '15.5px',
            fontWeight: 700,
            color: '#92400e',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ClipboardCheck size={17} /> Bước 1: Nhân viên tiếp nhận &amp; kiểm tra
        </h3>
        <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#78350f' }}>
          Kiểm tra điều kiện hủy đơn, xác nhận mức phí đề xuất và chuyển hồ sơ sang Bước 2 để Admin / Trưởng phòng phê duyệt.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>
              Mức phí hủy đề xuất (%)
            </label>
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
            <div style={{ fontSize: '12.5px', color: '#475569' }}>
              Hoàn dự kiến theo đề xuất:{' '}
              <strong style={{ color: '#15803d', fontSize: '14.5px' }}>
                {previewRefund.toLocaleString('vi-VN')} đ
              </strong>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>
            Ghi chú kiểm tra của nhân viên
          </label>
          <textarea
            rows={3}
            className="form-control"
            placeholder="VD: Đã liên hệ xác nhận với khách, khớp điều kiện hủy theo chính sách..."
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            maxLength={1000}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: '#d97706',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? 'Đang lưu...' : 'Xác nhận kiểm tra & Chuyển duyệt (Bước 1)'}
        </button>
      </form>
    </Can>
  );
}
