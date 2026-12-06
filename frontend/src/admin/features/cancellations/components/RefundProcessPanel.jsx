import { useState } from 'react';
import { Wallet, CheckCircle2, XCircle, PlayCircle, Zap } from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';

export const REFUND_STATUS_BADGE = {
  PENDING: { label: 'Chờ xử lý', bg: '#fef3c7', color: '#92400e' },
  PROCESSING: { label: 'Đang hoàn tiền', bg: '#e0f2fe', color: '#0369a1' },
  COMPLETED: { label: 'Đã hoàn thành', bg: '#dcfce7', color: '#166534' },
  FAILED: { label: 'Thất bại', bg: '#fee2e2', color: '#991b1b' },
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

/**
 * Panel Bước 3: Xử lý & theo dõi hoàn tiền (PENDING → PROCESSING → COMPLETED / FAILED + ZaloPay Refund) (II.5 #6–7)
 */
export default function RefundProcessPanel({ refunds = [], onUpdated }) {
  const [busyId, setBusyId] = useState(null);

  const runAction = async (refundId, fn, successText) => {
    try {
      setBusyId(refundId);
      await fn();
      if (successText) window.alert(successText);
      if (onUpdated) await onUpdated();
    } catch (err) {
      window.alert(err?.message || 'Thao tác hoàn tiền thất bại');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        padding: '20px',
      }}
    >
      <h3
        style={{
          margin: '0 0 14px 0',
          fontSize: '15.5px',
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        <Wallet size={17} color="#2563eb" /> Bước 3: Theo dõi &amp; Xử lý Hoàn tiền ({refunds.length})
      </h3>

      {refunds.length === 0 ? (
        <div style={{ fontSize: '13.5px', color: '#64748b' }}>
          Chưa phát sinh bản ghi hoàn tiền (bản ghi sẽ được tạo tự động sau khi phê duyệt hủy và số tiền hoàn &gt; 0).
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {refunds.map((rf) => {
            const meta = REFUND_STATUS_BADGE[rf.status] || {
              label: rf.status,
              bg: '#f1f5f9',
              color: '#475569',
            };
            const isBusy = busyId === rf._id;

            return (
              <div
                key={rf._id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '14px',
                  background: '#f8fafc',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginBottom: '8px',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '15px', color: '#15803d' }}>
                      {formatCurrency(rf.refund_amount)}
                    </strong>{' '}
                    <span style={{ fontSize: '13px', color: '#475569' }}>
                      ({rf.refund_method})
                    </span>
                  </div>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                      background: meta.bg,
                      color: meta.color,
                    }}
                  >
                    {meta.label}
                  </span>
                </div>

                {rf.note && (
                  <div style={{ fontSize: '12.5px', color: '#475569', marginBottom: '6px' }}>
                    Ghi chú: {rf.note}
                  </div>
                )}

                {(rf.zp_refund_id || rf.transaction_id) && (
                  <div style={{ fontSize: '12.5px', color: '#334155', marginBottom: '6px' }}>
                    Mã giao dịch hoàn: <code>{rf.zp_refund_id || rf.transaction_id}</code>
                  </div>
                )}

                {rf.completed_at && (
                  <div style={{ fontSize: '12px', color: '#166534', marginBottom: '8px' }}>
                    Hoàn tất lúc: {new Date(rf.completed_at).toLocaleString('vi-VN')}
                  </div>
                )}

                <Can perform={PERMISSIONS.REFUND_PROCESS}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                    {rf.status === 'PENDING' && (
                      <>
                        {rf.refund_method === 'ZALOPAY' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              if (!window.confirm('Thực hiện hoàn tiền tự động qua ZaloPay API?')) return;
                              runAction(
                                rf._id,
                                () => adminCancellationsApi.zaloPayRefund(rf._id),
                                'Hoàn tiền tự động qua ZaloPay thành công!'
                              );
                            }}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              background: '#0068ff',
                              color: '#ffffff',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Zap size={14} /> Hoàn tự động ZaloPay
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              rf._id,
                              () => adminCancellationsApi.processRefund(rf._id),
                              'Đã chuyển trạng thái hoàn tiền sang Đang xử lý (PROCESSING).'
                            )
                          }
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid #bfdbfe',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <PlayCircle size={14} /> Bắt đầu xử lý
                        </button>
                      </>
                    )}

                    {rf.status === 'PROCESSING' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          const txId = window.prompt('Nhập mã giao dịch hoàn tiền (tùy chọn):', '') || '';
                          runAction(
                            rf._id,
                            () => adminCancellationsApi.completeRefund(rf._id, { transaction_id: txId }),
                            'Đã xác nhận hoàn tiền thành công và gửi thông báo cho khách!'
                          );
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#16a34a',
                          color: '#ffffff',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <CheckCircle2 size={14} /> Xác nhận đã hoàn tiền
                      </button>
                    )}

                    {['PENDING', 'PROCESSING'].includes(rf.status) && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          const note = window.prompt('Nhập lý do hoàn tiền thất bại:', '');
                          if (note === null) return;
                          runAction(
                            rf._id,
                            () => adminCancellationsApi.failRefund(rf._id, { note }),
                            'Đã ghi nhận hoàn tiền thất bại.'
                          );
                        }}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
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
    </div>
  );
}
