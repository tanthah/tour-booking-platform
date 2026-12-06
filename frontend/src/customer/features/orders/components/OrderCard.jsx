import { Badge } from 'react-bootstrap';
import { Star, CheckCircle2 } from 'lucide-react';

const OrderCard = ({ order, reviewedKeys = [], onOpenReview, onNavigateDetail }) => {
  const canPayDeposit = order.order_status === 'PENDING_PAYMENT';
  const canPayRemaining = order.order_status === 'DEPOSIT_CONFIRMED' && order.remaining_amount > 0;

  return (
    <div
      className="p-3 mb-3 border rounded-3 bg-white shadow-sm"
      style={{ transition: 'box-shadow 0.2s ease' }}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-center pb-2 mb-2 border-bottom gap-2">
        <div>
          <span style={{ fontWeight: 800, fontSize: '15px', color: '#1e293b' }}>
            {order.order_code}
          </span>
          <span className="text-muted ms-2" style={{ fontSize: '12.5px' }}>
            ({new Date(order.created_at).toLocaleDateString('vi-VN')})
          </span>
          <span className="ms-2 badge bg-light text-secondary border">
            {order.payment_method === 'ZALOPAY' ? 'ZaloPay' : 'Tại quầy'}
          </span>
        </div>

        <div className="d-flex gap-2 align-items-center flex-wrap">
          {order.order_status === 'PENDING_PAYMENT' && <Badge bg="warning" text="dark">Chờ thanh toán</Badge>}
          {order.order_status === 'DEPOSIT_CONFIRMED' && <Badge bg="info">Đã cọc 30%</Badge>}
          {order.order_status === 'CONFIRMED' && <Badge bg="primary">Đã xác nhận</Badge>}
          {order.order_status === 'AWAITING_STAFF' && <Badge bg="danger">Chờ xử lý</Badge>}
          {order.order_status === 'COMPLETED' && <Badge bg="success">Hoàn thành</Badge>}
          {order.order_status === 'CANCELLED' && <Badge bg="danger">Đã hủy</Badge>}

          {order.payment_status === 'PENDING' && <Badge bg="secondary">Chưa thanh toán</Badge>}
          {order.payment_status === 'DEPOSIT_PAID' && <Badge bg="info">Đã nhận cọc</Badge>}
          {order.payment_status === 'PAID' && <Badge bg="success">Đã thanh toán đủ</Badge>}
          {order.payment_status === 'REFUNDED' && <Badge bg="dark">Đã hoàn tiền</Badge>}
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
              style={{ fontSize: '13.5px', color: '#334155', fontWeight: 600 }}
            >
              <div>
                • {it.tour_name} ({it.quantity} khách)
                {it.departure_date && (
                  <span className="text-muted fw-normal ms-2" style={{ fontSize: '12px' }}>
                    - Khởi hành: {new Date(it.departure_date).toLocaleDateString('vi-VN')}
                  </span>
                )}
              </div>

              {order.order_status === 'COMPLETED' && (
                <div>
                  {canReviewItem ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-warning text-white fw-semibold d-inline-flex align-items-center gap-1"
                      style={{ borderRadius: '6px', fontSize: '12px' }}
                      onClick={() => onOpenReview(order, it)}
                    >
                      <Star size={13} style={{ fill: '#ffffff' }} />
                      Đánh giá tour
                    </button>
                  ) : (
                    <span
                      className="badge bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1"
                      style={{ fontSize: '11.5px', fontWeight: 600 }}
                    >
                      <CheckCircle2 size={12} />
                      Đã đánh giá
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center pt-2 border-top gap-2">
        <div>
          <span style={{ fontSize: '13px', color: '#64748b' }}>Tổng: </span>
          <strong style={{ color: '#ea580c', fontSize: '16px' }}>
            {(order.total_amount || 0).toLocaleString('vi-VN')} đ
          </strong>
          {order.paid_amount > 0 && (
            <span className="ms-2 text-success" style={{ fontSize: '12.5px' }}>
              (Đã trả: {order.paid_amount.toLocaleString('vi-VN')} đ)
            </span>
          )}
          {order.remaining_amount > 0 && order.paid_amount > 0 && (
            <span className="ms-2 text-danger" style={{ fontSize: '12.5px' }}>
              (Còn nợ: {order.remaining_amount.toLocaleString('vi-VN')} đ)
            </span>
          )}
        </div>

        <div className="d-flex gap-2">
          {canPayDeposit && (
            <button
              type="button"
              className="btn btn-sm btn-warning text-dark fw-bold"
              style={{ borderRadius: '6px' }}
              onClick={() => onNavigateDetail(order._id)}
            >
              Thanh toán cọc ⚡
            </button>
          )}
          {canPayRemaining && (
            <button
              type="button"
              className="btn btn-sm btn-primary fw-bold"
              style={{ borderRadius: '6px' }}
              onClick={() => onNavigateDetail(order._id)}
            >
              Thanh toán số dư 70% ⚡
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            style={{ fontWeight: 600, borderRadius: '6px' }}
            onClick={() => onNavigateDetail(order._id)}
          >
            Chi tiết &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderCard;
