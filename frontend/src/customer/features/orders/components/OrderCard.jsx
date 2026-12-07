import { Star, CheckCircle2, CreditCard, ArrowRight } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';

const ORDER_STATUS_META = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warning' },
  DEPOSIT_CONFIRMED: { label: 'Đã cọc 30%', tone: 'info' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'primary' },
  AWAITING_STAFF: { label: 'Chờ xử lý', tone: 'danger' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' },
};

const PAYMENT_STATUS_META = {
  PENDING: { label: 'Chưa thanh toán', tone: 'neutral' },
  DEPOSIT_PAID: { label: 'Đã nhận cọc', tone: 'info' },
  PAID: { label: 'Đã thanh toán đủ', tone: 'success' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'neutral' },
};

const OrderCard = ({ order, reviewedKeys = [], onOpenReview, onNavigateDetail }) => {
  const canPayDeposit = order.order_status === 'PENDING_PAYMENT';
  const canPayRemaining = order.order_status === 'DEPOSIT_CONFIRMED' && order.remaining_amount > 0;
  const orderMeta = ORDER_STATUS_META[order.order_status];
  const paymentMeta = PAYMENT_STATUS_META[order.payment_status];

  return (
    <div className="cust-card p-3 mb-3">
      <div className="d-flex flex-wrap justify-content-between align-items-center pb-2 mb-2 border-bottom gap-2">
        <div className="d-flex align-items-center flex-wrap gap-2">
          <span
            style={{
              fontWeight: 800,
              fontSize: '0.9375rem',
              color: 'var(--cust-text)',
              fontFamily: 'var(--cust-font-mono)',
            }}
          >
            {order.order_code}
          </span>
          <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>
            ({formatDate(order.created_at)})
          </span>
          <StatusBadge tone="neutral" variant="tag">
            {order.payment_method === 'ZALOPAY' ? 'ZaloPay' : 'Tại quầy'}
          </StatusBadge>
        </div>

        <div className="d-flex gap-2 align-items-center flex-wrap">
          {orderMeta && <StatusBadge tone={orderMeta.tone}>{orderMeta.label}</StatusBadge>}
          {paymentMeta && <StatusBadge tone={paymentMeta.tone}>{paymentMeta.label}</StatusBadge>}
        </div>
      </div>

      {/* Tóm tắt tour trong đơn */}
      <div className="mb-2">
        {order.items?.map((it, idx) => {
          const reviewKey = `${order._id}_${it.tour_id}`;
          const isReviewed = reviewedKeys.includes(reviewKey);
          const canReviewItem = order.order_status === 'COMPLETED' && !isReviewed;

          return (
            <div
              key={idx}
              className="d-flex flex-wrap justify-content-between align-items-center gap-2 py-1"
              style={{ fontSize: '0.875rem', color: 'var(--cust-text-secondary)', fontWeight: 600 }}
            >
              <div>
                • {it.tour_name} ({it.quantity} khách)
                {it.departure_date && (
                  <span className="text-muted fw-normal ms-2 tabular-nums" style={{ fontSize: '0.75rem' }}>
                    - Khởi hành: {formatDate(it.departure_date)}
                  </span>
                )}
              </div>

              {order.order_status === 'COMPLETED' && (
                <div>
                  {canReviewItem ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => onOpenReview(order, it)}
                    >
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                      <span>Đánh giá tour</span>
                    </button>
                  ) : (
                    <StatusBadge tone="success" icon={<CheckCircle2 size={12} aria-hidden="true" />}>
                      Đã đánh giá
                    </StatusBadge>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center pt-2 border-top gap-2">
        <div className="tabular-nums">
          <span style={{ fontSize: '0.8125rem', color: 'var(--cust-muted)' }}>Tổng: </span>
          <strong style={{ color: 'var(--cust-primary)', fontSize: '1rem' }}>
            {formatCurrency(order.total_amount || 0)}
          </strong>
          {order.paid_amount > 0 && (
            <span className="ms-2" style={{ fontSize: '0.75rem', color: 'var(--cust-success-text)' }}>
              (Đã trả: {formatCurrency(order.paid_amount)})
            </span>
          )}
          {order.remaining_amount > 0 && order.paid_amount > 0 && (
            <span className="ms-2" style={{ fontSize: '0.75rem', color: 'var(--cust-danger)' }}>
              (Còn lại: {formatCurrency(order.remaining_amount)})
            </span>
          )}
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {canPayDeposit && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onNavigateDetail(order._id)}
            >
              <CreditCard size={14} aria-hidden="true" />
              <span>Thanh toán cọc</span>
            </button>
          )}
          {canPayRemaining && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => onNavigateDetail(order._id)}
            >
              <CreditCard size={14} aria-hidden="true" />
              <span>Thanh toán số dư 70%</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => onNavigateDetail(order._id)}
          >
            <span>Chi tiết</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
