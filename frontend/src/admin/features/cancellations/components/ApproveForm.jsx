import { useState } from 'react';
import { ShieldCheck, XCircle } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';

/**
 * Form Bước 2: Admin / Trưởng phòng có quyền `refund.approve` phê duyệt hoặc từ chối yêu cầu hủy (II.5 #5)
 */
export default function ApproveForm({ cancellation, onResolved }) {
  const defaultFee =
    cancellation?.recommended_fee_percent !== null &&
    cancellation?.recommended_fee_percent !== undefined
      ? cancellation.recommended_fee_percent
      : cancellation?.cancel_fee_percent ?? 0;

  const [feePercent, setFeePercent] = useState(String(defaultFee));
  const [approvalNote, setApprovalNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!cancellation || !['PENDING_REVIEW', 'REVIEWED'].includes(cancellation.status)) {
    return null;
  }

  const totalAmount = Number(cancellation.order_total_amount || 0);
  const paidAmount = Number(cancellation.paid_amount || 0);
  const numericFee = feePercent === '' ? defaultFee : Number(feePercent);
  const previewFeeAmt = Math.round((totalAmount * (Number.isNaN(numericFee) ? 0 : numericFee)) / 100);
  const previewRefund = Math.max(0, paidAmount - previewFeeAmt);

  const handleApprove = async () => {
    if (
      !window.confirm(
        `Phê duyệt hủy đơn hàng này với phí ${numericFee}% (hoàn ${previewRefund.toLocaleString('vi-VN')} đ)? Chỗ ngồi sẽ được giải phóng ngay.`
      )
    ) {
      return;
    }
    try {
      setSubmitting(true);
      await adminCancellationsApi.approveCancellation(cancellation._id, {
        cancel_fee_percent: feePercent === '' ? null : Number(feePercent),
        approval_note: approvalNote.trim(),
      });
      window.alert('Đã phê duyệt hủy đơn hàng thành công!');
      if (onResolved) await onResolved();
    } catch (err) {
      window.alert(err?.message || 'Không thể phê duyệt yêu cầu hủy');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    const reason = rejectReason.trim();
    if (!reason) {
      window.alert('Vui lòng nhập lý do từ chối trước khi bấm Từ chối.');
      return;
    }
    if (!window.confirm('Xác nhận từ chối yêu cầu hủy tour này? Đơn hàng vẫn giữ nguyên hiệu lực.')) {
      return;
    }
    try {
      setSubmitting(true);
      await adminCancellationsApi.rejectCancellation(cancellation._id, { reason });
      window.alert('Đã từ chối yêu cầu hủy tour.');
      if (onResolved) await onResolved();
    } catch (err) {
      window.alert(err?.message || 'Không thể từ chối yêu cầu hủy');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.REFUND_APPROVE}>
      <div
        style={{
          background: '#f0fdf4',
          borderRadius: '12px',
          border: '1px solid #bbf7d0',
          padding: '20px',
        }}
      >
        <h3
          style={{
            margin: '0 0 8px 0',
            fontSize: '15.5px',
            fontWeight: 700,
            color: '#166534',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ShieldCheck size={17} /> Bước 2: Phê duyệt hoặc Từ chối hủy tour
        </h3>
        <p style={{ margin: '0 0 14px 0', fontSize: '13px', color: '#14532d' }}>
          Khi phê duyệt, hệ thống sẽ chuyển đơn sang <strong>CANCELLED</strong>, tự động giải phóng chỗ ngồi, hoàn lượt coupon và khởi tạo bản ghi hoàn tiền (nếu có).
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>
              Mức phí hủy chốt (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              className="form-control"
              value={feePercent}
              onChange={(e) => setFeePercent(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
            <div style={{ fontSize: '13px', color: '#334155' }}>
              Số tiền hoàn chốt:{' '}
              <strong style={{ color: '#15803d', fontSize: '15px' }}>
                {previewRefund.toLocaleString('vi-VN')} đ
              </strong>
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>
            Ghi chú phê duyệt (nếu duyệt)
          </label>
          <input
            type="text"
            className="form-control"
            placeholder="VD: Duyệt hủy theo đề xuất nhân viên..."
            value={approvalNote}
            onChange={(e) => setApprovalNote(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px', color: '#991b1b' }}>
            Lý do từ chối (bắt buộc nếu bấm Từ chối)
          </label>
          <input
            type="text"
            className="form-control"
            placeholder="Nhập lý do từ chối gửi tới khách hàng..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={submitting}
            onClick={handleApprove}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: '#16a34a',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '13.5px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <ShieldCheck size={15} />
            {submitting ? 'Đang xử lý...' : 'Phê duyệt hủy tour'}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleReject}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid #fecaca',
              background: '#fef2f2',
              color: '#dc2626',
              fontWeight: 700,
              fontSize: '13.5px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <XCircle size={15} /> Từ chối yêu cầu
          </button>
        </div>
      </div>
    </Can>
  );
}
