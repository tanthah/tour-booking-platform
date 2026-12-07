import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency, formatDateTime } from '../../../shared/utils/formatters';

const PAYMENT_TX_META = {
  success: { label: 'Thành công', tone: 'success' },
  pending: { label: 'Đang chờ', tone: 'warning' },
  expired: { label: 'Hết hạn', tone: 'neutral' },
};

const REFUND_TX_META = {
  COMPLETED: { label: 'Đã hoàn', tone: 'success' },
  PROCESSING: { label: 'Đang hoàn', tone: 'warning' },
  PENDING: { label: 'Chờ duyệt', tone: 'neutral' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
};

const OrderPaymentHistory = ({ payments = [], refunds = [] }) => {
  if (payments.length === 0 && refunds.length === 0) return null;

  return (
    <div className="cust-card p-4 mb-4">
      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--cust-text)', marginBottom: '16px' }}>
        Lịch sử thanh toán &amp; hoàn tiền
      </h3>

      {payments.map((pm) => {
        const meta = PAYMENT_TX_META[pm.status] || { label: 'Thất bại', tone: 'danger' };
        return (
          <div
            key={pm._id}
            className="p-3 mb-2 rounded border"
            style={{ backgroundColor: 'var(--cust-bg-page)', fontSize: '0.8125rem' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1 gap-2 flex-wrap">
              <strong className="tabular-nums">
                {pm.payment_type === 'deposit'
                  ? 'Đợt 1 (Đặt cọc 30%)'
                  : pm.payment_type === 'remaining'
                    ? 'Đợt 2 (Số dư 70%)'
                    : 'Thanh toán 100%'}
                :&nbsp;
                <span style={{ color: 'var(--cust-secondary)', fontSize: '0.9375rem' }}>
                  {formatCurrency(pm.amount)}
                </span>
              </strong>
              <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
            </div>
            <div style={{ color: 'var(--cust-muted)' }}>
              Cổng: ZaloPay | Mã GD: <strong style={{ fontFamily: 'var(--cust-font-mono)' }}>{pm.app_trans_id}</strong>
              {pm.zp_trans_id && ` (Mã ZaloPay: ${pm.zp_trans_id})`}
            </div>
            <div className="tabular-nums" style={{ color: 'var(--cust-muted)', fontSize: '0.75rem' }}>
              Thời gian: {formatDateTime(pm.createdAt)}
              {pm.paid_at && ` | Đã nhận: ${formatDateTime(pm.paid_at)}`}
            </div>
          </div>
        );
      })}

      {refunds.map((rf) => {
        const meta = REFUND_TX_META[rf.status] || { label: 'Thất bại', tone: 'danger' };
        return (
          <div
            key={rf._id}
            className="p-3 mb-2 rounded border"
            style={{ backgroundColor: 'var(--cust-danger-soft)', borderColor: 'var(--cust-danger-border)', fontSize: '0.8125rem' }}
          >
            <div className="d-flex justify-content-between align-items-center mb-1 gap-2 flex-wrap">
              <strong className="tabular-nums">
                Hoàn tiền:&nbsp;
                <span style={{ color: 'var(--cust-primary)', fontSize: '0.9375rem' }}>
                  {formatCurrency(rf.refund_amount)}
                </span>
              </strong>
              <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
            </div>
            <div className="tabular-nums" style={{ color: 'var(--cust-muted)' }}>
              Phương thức: {rf.refund_method} | Tạo lúc: {formatDateTime(rf.created_at)}
            </div>
            {rf.transaction_id && (
              <div>
                Mã GD hoàn tiền: <strong style={{ fontFamily: 'var(--cust-font-mono)' }}>{rf.transaction_id}</strong>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default OrderPaymentHistory;
