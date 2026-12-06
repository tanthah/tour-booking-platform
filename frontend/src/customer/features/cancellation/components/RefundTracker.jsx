import { Badge } from 'react-bootstrap';

const CANCEL_STATUS_LABEL = {
  PENDING_REVIEW: { text: 'Chờ nhân viên tiếp nhận', bg: 'warning', textDark: true },
  REVIEWED: { text: 'Đã kiểm tra · Chờ duyệt', bg: 'info', textDark: false },
  APPROVED: { text: 'Đã phê duyệt hủy', bg: 'success', textDark: false },
  REJECTED: { text: 'Yêu cầu bị từ chối', bg: 'danger', textDark: false },
};

const REFUND_STATUS_LABEL = {
  PENDING: { text: 'Chờ xử lý hoàn tiền', bg: 'warning', textDark: true },
  PROCESSING: { text: 'Đang chuyển khoản hoàn tiền', bg: 'info', textDark: false },
  COMPLETED: { text: 'Đã hoàn tiền thành công', bg: 'success', textDark: false },
  FAILED: { text: 'Hoàn tiền thất bại', bg: 'danger', textDark: false },
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;
const formatDateTime = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '-');

/**
 * Thanh theo dõi tiến trình hủy tour & hoàn tiền cho khách hàng (I.6 #7)
 */
const RefundTracker = ({ cancellationRequests = [], refunds = [] }) => {
  if (cancellationRequests.length === 0 && refunds.length === 0) return null;

  const latestReq = cancellationRequests[0] || null;
  const linkedRefund = latestReq?.refund_id || refunds[0] || null;

  const isRejected = latestReq?.status === 'REJECTED';

  const steps = [
    {
      key: 'requested',
      label: 'Gửi yêu cầu',
      done: Boolean(latestReq),
      time: latestReq?.created_at,
    },
    {
      key: 'reviewed',
      label: 'Nhân viên kiểm tra',
      done: latestReq
        ? ['REVIEWED', 'APPROVED', 'REJECTED'].includes(latestReq.status)
        : false,
      time: latestReq?.reviewed_at,
    },
    {
      key: 'approved',
      label: isRejected ? 'Bị từ chối' : 'Phê duyệt hủy',
      done: latestReq ? ['APPROVED', 'REJECTED'].includes(latestReq.status) : Boolean(linkedRefund),
      failed: isRejected,
      time: latestReq?.approved_at,
    },
    {
      key: 'refunded',
      label: 'Hoàn tiền',
      done: linkedRefund?.status === 'COMPLETED',
      active: linkedRefund && ['PENDING', 'PROCESSING'].includes(linkedRefund.status),
      failed: linkedRefund?.status === 'FAILED',
      time: linkedRefund?.completed_at,
    },
  ];

  const reqMeta = latestReq ? CANCEL_STATUS_LABEL[latestReq.status] : null;
  const refundMeta = linkedRefund ? REFUND_STATUS_LABEL[linkedRefund.status] : null;

  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '20px',
        border: '1px solid #e2e8f0',
      }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1e293b', margin: 0 }}>
          Tiến Trình Hủy Tour &amp; Hoàn Tiền
        </h3>
        <div className="d-flex gap-2 flex-wrap">
          {reqMeta && (
            <Badge bg={reqMeta.bg} text={reqMeta.textDark ? 'dark' : undefined}>
              {reqMeta.text}
            </Badge>
          )}
          {refundMeta && (
            <Badge bg={refundMeta.bg} text={refundMeta.textDark ? 'dark' : undefined}>
              {refundMeta.text}
            </Badge>
          )}
        </div>
      </div>

      {/* Stepper */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '8px',
          marginBottom: '18px',
        }}
      >
        {steps.map((step, idx) => {
          const bg = step.failed
            ? '#fee2e2'
            : step.done
              ? '#dcfce7'
              : step.active
                ? '#e0f2fe'
                : '#f1f5f9';
          const color = step.failed
            ? '#b91c1c'
            : step.done
              ? '#15803d'
              : step.active
                ? '#0369a1'
                : '#64748b';

          return (
            <div
              key={step.key}
              style={{
                background: bg,
                color,
                borderRadius: '10px',
                padding: '10px 8px',
                textAlign: 'center',
                fontSize: '12px',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '13px', marginBottom: '2px' }}>
                {idx + 1}. {step.label}
              </div>
              <div style={{ fontSize: '11px', opacity: 0.85 }}>
                {step.time ? formatDateTime(step.time) : step.active ? 'Đang xử lý' : 'Chưa tới bước'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Chi tiết yêu cầu hủy gần nhất */}
      {latestReq && (
        <div
          className="p-3 rounded mb-2"
          style={{ background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '13.5px' }}
        >
          <div className="mb-1">
            <strong>Lý do hủy:</strong> {latestReq.reason}
          </div>
          <div className="mb-1">
            <strong>Phí hủy áp dụng:</strong>{' '}
            {latestReq.approved_fee_percent ?? latestReq.cancel_fee_percent}% ·{' '}
            <strong>Hoàn tiền dự kiến/duyệt:</strong>{' '}
            <span style={{ color: '#16a34a', fontWeight: 700 }}>
              {formatCurrency(
                latestReq.approved_refund_amount ?? latestReq.estimated_refund_amount
              )}
            </span>
          </div>
          {latestReq.rejected_reason && (
            <div className="mt-2 p-2 rounded" style={{ background: '#fef2f2', color: '#b91c1c' }}>
              <strong>Lý do từ chối:</strong> {latestReq.rejected_reason}
            </div>
          )}
        </div>
      )}

      {/* Chi tiết hoàn tiền */}
      {linkedRefund && (
        <div
          className="p-3 rounded"
          style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '13.5px' }}
        >
          <div className="d-flex flex-wrap justify-content-between gap-2">
            <div>
              <strong>Số tiền hoàn:</strong>{' '}
              <span style={{ color: '#15803d', fontWeight: 700 }}>
                {formatCurrency(linkedRefund.refund_amount)}
              </span>{' '}
              ({linkedRefund.refund_method})
            </div>
            {(linkedRefund.zp_refund_id || linkedRefund.transaction_id) && (
              <div style={{ fontSize: '12.5px', color: '#475569' }}>
                Mã GD: <code>{linkedRefund.zp_refund_id || linkedRefund.transaction_id}</code>
              </div>
            )}
          </div>
          {linkedRefund.completed_at && (
            <div style={{ fontSize: '12.5px', color: '#166534', marginTop: '4px' }}>
              Hoàn tất lúc: {formatDateTime(linkedRefund.completed_at)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default RefundTracker;
