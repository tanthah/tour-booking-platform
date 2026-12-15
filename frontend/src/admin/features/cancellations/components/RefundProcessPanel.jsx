import { useState } from 'react';
import { Wallet, CheckCircle2, XCircle, PlayCircle, Zap } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import { REFUND_STATUS_BADGE } from '../constants/cancellationsConstants';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import {
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  PromptDialog,
  ReasonDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

/**
 * Panel Bước 3: Xử lý & theo dõi hoàn tiền (PENDING → PROCESSING → COMPLETED / FAILED + ZaloPay Refund) (II.5 #6–7)
 */
export default function RefundProcessPanel({ refunds = [], onUpdated }) {
  const { showSuccess, showError } = useAdminFeedback();

  const [busyId, setBusyId] = useState(null);
  const [zaloTarget, setZaloTarget] = useState(null);
  const [completeTargetId, setCompleteTargetId] = useState(null);
  const [failTargetId, setFailTargetId] = useState(null);

  const runAction = async (refundId, fn, successText) => {
    try {
      setBusyId(refundId);
      const res = await fn();
      const resolvedSuccess =
        typeof successText === 'function' ? successText(res) : successText;
      if (resolvedSuccess) showSuccess(resolvedSuccess);
      setZaloTarget(null);
      setCompleteTargetId(null);
      setFailTargetId(null);
      if (onUpdated) await onUpdated();
    } catch (err) {
      showError(parseAdminError(err, 'Thao tác hoàn tiền thất bại').message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card">
      <h3 className="admin-card-title" style={{ marginBottom: '14px' }}>
        <Wallet size={17} className="admin-text-primary" /> Bước 3: Theo dõi &amp; Xử lý Hoàn tiền (
        {refunds.length})
      </h3>

      {refunds.length === 0 ? (
        <EmptyState
          compact
          title="Chưa phát sinh bản ghi hoàn tiền"
          description="Bản ghi sẽ được tạo tự động sau khi phê duyệt hủy và số tiền hoàn > 0."
        />
      ) : (
        <div className="admin-stack-sm">
          {refunds.map((rf) => {
            const isBusy = busyId === rf._id;

            return (
              <div key={rf._id} className="admin-subcard admin-subcard--muted">
                <div className="admin-kv-row" style={{ flexWrap: 'wrap', marginBottom: '8px' }}>
                  <div>
                    <strong className="admin-text-success" style={{ fontSize: '0.95rem' }}>
                      {formatCurrency(rf.refund_amount)}
                    </strong>{' '}
                    <span className="admin-cell-sub">({rf.refund_method})</span>
                  </div>
                  <StatusBadge status={rf.status} statusMap={REFUND_STATUS_BADGE} />
                </div>

                {rf.note && (
                  <div className="admin-cell-sub" style={{ marginBottom: '6px' }}>
                    Ghi chú: {rf.note}
                  </div>
                )}

                {(rf.zp_refund_id || rf.transaction_id) && (
                  <div className="admin-cell-sub" style={{ marginBottom: '6px' }}>
                    Mã giao dịch hoàn:{' '}
                    <code className="admin-code-text">{rf.zp_refund_id || rf.transaction_id}</code>
                  </div>
                )}

                {rf.completed_at && (
                  <div className="admin-cell-sub admin-text-success" style={{ marginBottom: '8px' }}>
                    Hoàn tất lúc: {new Date(rf.completed_at).toLocaleString('vi-VN')}
                  </div>
                )}

                <Can perform={PERMISSIONS.REFUND_PROCESS}>
                  <div
                    className="admin-row-gap-sm"
                    style={{ flexWrap: 'wrap', marginTop: '8px' }}
                  >
                    {['PENDING', 'FAILED'].includes(rf.status) && (
                      <>
                        {rf.refund_method === 'ZALOPAY' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => setZaloTarget(rf)}
                          >
                            <Zap size={14} />{' '}
                            {rf.status === 'FAILED'
                              ? 'Thử lại hoàn ZaloPay'
                              : 'Hoàn tự động ZaloPay'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              rf._id,
                              () => adminCancellationsApi.processRefund(rf._id),
                              'Đã chuyển trạng thái hoàn tiền sang Đang xử lý (PROCESSING).',
                            )
                          }
                        >
                          <PlayCircle size={14} />{' '}
                          {rf.status === 'FAILED' ? 'Chuyển xử lý thủ công' : 'Bắt đầu xử lý'}
                        </button>
                      </>
                    )}

                    {rf.status === 'PROCESSING' && (
                      <>
                        {rf.refund_method === 'ZALOPAY' && (
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => setZaloTarget(rf)}
                          >
                            <Zap size={14} />{' '}
                            {rf.m_refund_id
                              ? 'Đồng bộ kết quả ZaloPay'
                              : 'Hoàn tự động ZaloPay'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          disabled={isBusy}
                          onClick={() => setCompleteTargetId(rf._id)}
                        >
                          <CheckCircle2 size={14} /> Xác nhận đã hoàn tiền
                        </button>
                      </>
                    )}

                    {['PENDING', 'PROCESSING'].includes(rf.status) && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        disabled={isBusy}
                        onClick={() => setFailTargetId(rf._id)}
                      >
                        <XCircle size={14} /> Đánh dấu thất bại
                      </button>
                    )}
                  </div>
                </Can>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        show={Boolean(zaloTarget)}
        title={
          zaloTarget?.status === 'PROCESSING' && zaloTarget?.m_refund_id
            ? 'Đồng bộ kết quả hoàn tiền ZaloPay'
            : 'Hoàn tiền tự động ZaloPay'
        }
        message={
          zaloTarget?.status === 'PROCESSING' && zaloTarget?.m_refund_id
            ? 'Truy vấn trạng thái hoàn tiền mới nhất từ ZaloPay cho giao dịch này?'
            : 'Thực hiện hoàn tiền tự động qua ZaloPay API cho giao dịch này?'
        }
        confirmText={
          zaloTarget?.status === 'PROCESSING' && zaloTarget?.m_refund_id
            ? 'Đồng bộ ZaloPay'
            : 'Hoàn tiền ZaloPay'
        }
        variant="primary"
        loading={Boolean(busyId)}
        onConfirm={() =>
          zaloTarget &&
          runAction(
            zaloTarget._id,
            () => adminCancellationsApi.zaloPayRefund(zaloTarget._id),
            (res) =>
              res?.data?.return_code === 3
                ? 'ZaloPay đã tiếp nhận yêu cầu hoàn tiền (Đang xử lý). Bấm Đồng bộ để kiểm tra kết quả.'
                : 'Hoàn tiền tự động qua ZaloPay thành công!',
          )
        }
        onCancel={() => !busyId && setZaloTarget(null)}
      />

      <PromptDialog
        show={Boolean(completeTargetId)}
        title="Xác nhận đã hoàn tiền"
        description="Nhập mã giao dịch hoàn tiền (tùy chọn) để lưu đối soát."
        label="Mã giao dịch hoàn tiền"
        placeholder="Để trống nếu không có..."
        inputType="text"
        required={false}
        confirmText="Xác nhận hoàn tiền"
        variant="primary"
        loading={Boolean(busyId)}
        onConfirm={(txId) =>
          completeTargetId &&
          runAction(
            completeTargetId,
            () =>
              adminCancellationsApi.completeRefund(completeTargetId, {
                transaction_id: txId || '',
              }),
            'Đã xác nhận hoàn tiền thành công và gửi thông báo cho khách!',
          )
        }
        onClose={() => !busyId && setCompleteTargetId(null)}
      />

      <ReasonDialog
        show={Boolean(failTargetId)}
        title="Đánh dấu hoàn tiền thất bại"
        label="Lý do hoàn tiền thất bại"
        placeholder="Nhập lý do hoàn tiền thất bại..."
        confirmText="Xác nhận thất bại"
        variant="danger"
        minLength={1}
        loading={Boolean(busyId)}
        onConfirm={(note) =>
          failTargetId &&
          runAction(
            failTargetId,
            () => adminCancellationsApi.failRefund(failTargetId, { note }),
            'Đã ghi nhận hoàn tiền thất bại.',
          )
        }
        onClose={() => !busyId && setFailTargetId(null)}
      />
    </div>
  );
}
