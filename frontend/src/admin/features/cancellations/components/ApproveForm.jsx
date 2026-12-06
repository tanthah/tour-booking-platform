import { useState } from 'react';
import { ShieldCheck, XCircle } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { ConfirmDialog } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

/**
 * Form Bước 2: Admin / Trưởng phòng có quyền `refund.approve` phê duyệt hoặc từ chối yêu cầu hủy (II.5 #5)
 */
export default function ApproveForm({ cancellation, onResolved }) {
  const { showSuccess, showError } = useAdminFeedback();

  const defaultFee =
    cancellation?.recommended_fee_percent !== null &&
    cancellation?.recommended_fee_percent !== undefined
      ? cancellation.recommended_fee_percent
      : (cancellation?.cancel_fee_percent ?? 0);

  const [feePercent, setFeePercent] = useState(String(defaultFee));
  const [approvalNote, setApprovalNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmMode, setConfirmMode] = useState(null); // 'APPROVE' | 'REJECT' | null

  if (!cancellation || !['PENDING_REVIEW', 'REVIEWED'].includes(cancellation.status)) {
    return null;
  }

  const totalAmount = Number(cancellation.order_total_amount || 0);
  const paidAmount = Number(cancellation.paid_amount || 0);
  const numericFee = feePercent === '' ? defaultFee : Number(feePercent);
  const previewFeeAmt = Math.round(
    (totalAmount * (Number.isNaN(numericFee) ? 0 : numericFee)) / 100,
  );
  const previewRefund = Math.max(0, paidAmount - previewFeeAmt);

  const handleRequestReject = () => {
    if (!rejectReason.trim()) {
      setRejectError('Vui lòng nhập lý do từ chối trước khi bấm Từ chối.');
      return;
    }
    setRejectError('');
    setConfirmMode('REJECT');
  };

  const handleConfirmApprove = async () => {
    try {
      setSubmitting(true);
      await adminCancellationsApi.approveCancellation(cancellation._id, {
        cancel_fee_percent: feePercent === '' ? null : Number(feePercent),
        approval_note: approvalNote.trim(),
      });
      showSuccess('Đã phê duyệt hủy đơn hàng thành công!');
      setConfirmMode(null);
      if (onResolved) await onResolved();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể phê duyệt yêu cầu hủy').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    try {
      setSubmitting(true);
      await adminCancellationsApi.rejectCancellation(cancellation._id, {
        reason: rejectReason.trim(),
      });
      showSuccess('Đã từ chối yêu cầu hủy tour.');
      setConfirmMode(null);
      if (onResolved) await onResolved();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể từ chối yêu cầu hủy').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Can perform={PERMISSIONS.REFUND_APPROVE}>
      <div className="admin-step-card admin-step-card--success">
        <h3 className="admin-step-title">
          <ShieldCheck size={17} /> Bước 2: Phê duyệt hoặc Từ chối hủy tour
        </h3>
        <p className="admin-step-desc">
          Khi phê duyệt, hệ thống sẽ chuyển đơn sang <strong>CANCELLED</strong>, tự động giải phóng
          chỗ ngồi, hoàn lượt coupon và khởi tạo bản ghi hoàn tiền (nếu có).
        </p>

        <div className="admin-grid-2" style={{ marginBottom: '12px' }}>
          <div>
            <label className="form-label">Mức phí hủy chốt (%)</label>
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
            <div className="admin-cell-sub">
              Số tiền hoàn chốt:{' '}
              <strong className="admin-text-success" style={{ fontSize: '0.95rem' }}>
                {previewRefund.toLocaleString('vi-VN')} đ
              </strong>
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Ghi chú phê duyệt (nếu duyệt)</label>
          <input
            type="text"
            className="form-control"
            placeholder="VD: Duyệt hủy theo đề xuất nhân viên..."
            value={approvalNote}
            onChange={(e) => setApprovalNote(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div className="form-group">
          <label className="form-label admin-text-danger">
            Lý do từ chối (bắt buộc nếu bấm Từ chối)
          </label>
          <input
            type="text"
            className={`form-control ${rejectError ? 'is-invalid' : ''}`.trim()}
            placeholder="Nhập lý do từ chối gửi tới khách hàng..."
            value={rejectReason}
            onChange={(e) => {
              setRejectReason(e.target.value);
              if (rejectError) setRejectError('');
            }}
            maxLength={1000}
          />
          {rejectError && (
            <span className="admin-field-error" role="alert">
              {rejectError}
            </span>
          )}
        </div>

        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-success"
            disabled={submitting}
            onClick={() => setConfirmMode('APPROVE')}
          >
            <ShieldCheck size={15} />
            <span>{submitting ? 'Đang xử lý...' : 'Phê duyệt hủy tour'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={submitting}
            onClick={handleRequestReject}
          >
            <XCircle size={15} />
            <span>Từ chối yêu cầu</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        show={confirmMode === 'APPROVE'}
        title="Phê duyệt hủy tour"
        message={`Phê duyệt hủy đơn hàng này với phí ${numericFee}% (hoàn ${previewRefund.toLocaleString('vi-VN')} đ)? Chỗ ngồi sẽ được giải phóng ngay.`}
        confirmText="Phê duyệt hủy"
        variant="primary"
        loading={submitting}
        onConfirm={handleConfirmApprove}
        onCancel={() => !submitting && setConfirmMode(null)}
      />

      <ConfirmDialog
        show={confirmMode === 'REJECT'}
        title="Từ chối yêu cầu hủy tour"
        message="Xác nhận từ chối yêu cầu hủy tour này? Đơn hàng vẫn giữ nguyên hiệu lực."
        confirmText="Từ chối yêu cầu"
        variant="danger"
        loading={submitting}
        onConfirm={handleConfirmReject}
        onCancel={() => !submitting && setConfirmMode(null)}
      />
    </Can>
  );
}
