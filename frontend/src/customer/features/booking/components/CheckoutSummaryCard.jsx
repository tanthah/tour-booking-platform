import { Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Clock, Users, Tag, Sparkles, X, Receipt } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency } from '../../../shared/utils/formatters';

/**
 * CheckoutSummaryCard - Khối tóm tắt chi phí & Nút xác nhận đặt tour
 * - Chứa phần nhập mã giảm giá và hiển thị số tiền giảm
 * - Hiển thị đầy đủ thông tin: Ngày đi, Nơi khởi hành, Điểm đến, Thời lượng, Phương tiện, Chi tiết khách
 */
const CheckoutSummaryCard = ({
  selectedCartItems,
  subtotal,
  totalAmount,
  submitting,
  paymentType = 'FULL',
  couponCode = '',
  setCouponCode,
  discount = 0,
  appliedCoupon = '',
  couponMessage = '',
  couponError = false,
  onApplyCoupon,
  onRecommendCoupon,
  onRemoveCoupon,
  canBook = true,
}) => {
  const isDeposit = paymentType === 'DEPOSIT_30' || paymentType === 'DEPOSIT';
  const depositAmount = Math.ceil((totalAmount || 0) * 0.3);
  const remainingAmount = (totalAmount || 0) - depositAmount;
  const amountToPay = isDeposit ? depositAmount : (totalAmount || 0);
  // Format ngày đi
  const formatDepartureDate = (dateStr) => {
    if (!dateStr) return 'Chưa xác định';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Chưa xác định';
      return d.toLocaleDateString('vi-VN', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return 'Chưa xác định';
    }
  };

  return (
    <div className="checkout-card checkout-summary-sticky">
      <h3 className="checkout-card-title">
        Tóm tắt đơn đặt ({selectedCartItems.length} tour)
      </h3>

      <div className="mb-3" style={{ borderBottom: '1px solid var(--cust-border-subtle)', paddingBottom: '12px' }}>
        {selectedCartItems.map((item) => (
          <div
            key={item._id}
            className="mb-3 p-3"
            style={{ background: 'var(--cust-bg-page)', borderRadius: 'var(--cust-radius-md)', border: '1px solid var(--cust-border)' }}
          >
            {/* Tên Tour */}
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--cust-text)', marginBottom: '8px', lineHeight: 1.4 }}>
              {item.title}
            </div>

            {/* Thông tin chuyến đi */}
            <div className="d-flex flex-column gap-1 mb-2" style={{ fontSize: '12.5px', color: 'var(--cust-text-secondary)' }}>
              <div className="d-flex align-items-center gap-2">
                <Calendar size={14} style={{ color: 'var(--cust-primary)' }} />
                <span>Ngày đi: <strong className="text-dark">{formatDepartureDate(item.departure_date)}</strong></span>
              </div>
              {(item.meeting_point || item.departure_location) && (
                <div className="d-flex align-items-center gap-2">
                  <MapPin size={14} style={{ color: 'var(--cust-info)' }} />
                  <span>Điểm tập trung: <strong className="text-dark">{item.meeting_point || item.departure_location}</strong></span>
                </div>
              )}
              {item.destination_location && (
                <div className="d-flex align-items-center gap-2">
                  <MapPin size={14} style={{ color: 'var(--cust-success)' }} />
                  <span>Đến: <strong className="text-dark">{item.destination_location}</strong></span>
                </div>
              )}
              {item.duration && (
                <div className="d-flex align-items-center gap-2">
                  <Clock size={14} style={{ color: 'var(--cust-secondary)' }} />
                  <span>Thời gian: <strong className="text-dark">{item.duration}</strong></span>
                </div>
              )}
            </div>

            {/* Chi tiết số lượng khách & Đơn giá */}
            <div
              className="mt-2 pt-2"
              style={{ borderTop: '1px dashed var(--cust-border-strong)', fontSize: '12.5px', color: 'var(--cust-text-secondary)' }}
            >
              <div className="d-flex align-items-center gap-1 mb-1">
                <Users size={13} style={{ color: 'var(--cust-muted)' }} />
                <span style={{ fontWeight: 600 }}>Chi tiết hành khách:</span>
              </div>
              <div className="ps-3 tabular-nums">
                <div>
                  • {item.quantity_adult || 1} người lớn × {formatCurrency(item.price_adult || item.price || 0)}
                </div>
                {item.quantity_child > 0 && (
                  <div>
                    • {item.quantity_child} trẻ em × {formatCurrency(item.price_child ?? Math.round((item.price_adult || 0) * 0.6))}
                  </div>
                )}
                {item.quantity_baby > 0 && (
                  <div>
                    • {item.quantity_baby} em bé × {formatCurrency(item.price_baby ?? Math.round((item.price_adult || 0) * 0.2))}
                  </div>
                )}
              </div>
            </div>

            {/* Thành tiền tour */}
            <div
              className="d-flex justify-content-between align-items-center mt-2 pt-2"
              style={{ borderTop: '1px solid var(--cust-border)' }}
            >
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--cust-muted)' }}>Thành tiền:</span>
              <span className="tabular-nums" style={{ fontWeight: 800, fontSize: '0.9375rem', color: 'var(--cust-primary)' }}>
                {formatCurrency(item.item_total || 0)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Phần nhập mã giảm giá trong tóm tắt tour */}
      <div
        className="mb-3 p-3"
        style={{
          background: 'var(--cust-bg-page)',
          borderRadius: 'var(--cust-radius-md)',
          border: '1px solid var(--cust-border)',
        }}
      >
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex align-items-center gap-2" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--cust-text)' }}>
            <Tag size={15} style={{ color: 'var(--cust-primary)' }} />
            <span>Mã giảm giá ưu đãi</span>
          </div>
          {onRecommendCoupon && !appliedCoupon && (
            <button
              type="button"
              className="btn btn-link p-0 d-inline-flex align-items-center gap-1"
              style={{ fontSize: '0.75rem', fontWeight: 700 }}
              onClick={onRecommendCoupon}
              title="Tìm mã giảm giá tiết kiệm nhất cho đơn này"
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>Gợi ý mã tốt nhất</span>
            </button>
          )}
        </div>

        {appliedCoupon ? (
          <div className="d-flex justify-content-between align-items-center bg-white p-2 rounded border gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <StatusBadge tone="success" variant="tag">{appliedCoupon}</StatusBadge>
              <span className="tabular-nums" style={{ fontSize: '0.8125rem', color: 'var(--cust-success-text)', fontWeight: 600 }}>
                Giảm: -{formatCurrency(discount)}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              onClick={onRemoveCoupon}
              title="Xóa mã giảm giá"
            >
              <X size={13} aria-hidden="true" />
              <span>Bỏ mã</span>
            </button>
          </div>
        ) : (
          <div className="d-flex gap-2">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="VD: TOURMUAHE2024"
              aria-label="Nhập mã giảm giá"
              value={couponCode}
              onChange={(e) => setCouponCode && setCouponCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (onApplyCoupon) onApplyCoupon();
                }
              }}
              style={{ fontFamily: 'var(--cust-font-mono)' }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm flex-shrink-0"
              onClick={onApplyCoupon}
              disabled={!couponCode.trim()}
            >
              Áp dụng
            </button>
          </div>
        )}

        {couponMessage && (
          <div
            style={{
              fontSize: '12px',
              marginTop: '6px',
              color: couponError ? 'var(--cust-danger)' : 'var(--cust-success)',
              fontWeight: 600,
            }}
          >
            {couponMessage}
          </div>
        )}
      </div>

      {/* Chi tiết thanh toán */}
      <div className="d-flex justify-content-between mb-2 tabular-nums" style={{ fontSize: '0.875rem', color: 'var(--cust-muted)' }}>
        <span>Tạm tính:</span>
        <span style={{ fontWeight: 700, color: 'var(--cust-text)' }}>{formatCurrency(subtotal)}</span>
      </div>

      {discount > 0 && (
        <div className="d-flex justify-content-between mb-2 tabular-nums" style={{ fontSize: '0.875rem', color: 'var(--cust-success-text)' }}>
          <span>Giảm giá ({appliedCoupon}):</span>
          <span style={{ fontWeight: 700 }}>-{formatCurrency(discount)}</span>
        </div>
      )}

      <div
        className="d-flex justify-content-between pt-3 mb-2 tabular-nums"
        style={{ borderTop: '1px solid var(--cust-border)', fontSize: '0.9375rem' }}
      >
        <span style={{ fontWeight: 700, color: 'var(--cust-text)' }}>Tổng đơn hàng:</span>
        <span style={{ fontWeight: 800, fontSize: '1.0625rem', color: 'var(--cust-text)' }}>
          {formatCurrency(totalAmount || 0)}
        </span>
      </div>

      {/* Hiển thị số tiền thực tế cần thanh toán ngay */}
      {isDeposit ? (
        <div className="deposit-info-box mb-4 tabular-nums">
          <div className="d-flex align-items-center gap-1">
            <Receipt size={15} style={{ color: 'var(--cust-primary-text)' }} aria-hidden="true" />
            <span>Mức thanh toán: <strong>Đặt cọc 30%</strong></span>
          </div>
          <div className="mt-1">Thanh toán ngay: <span className="deposit-pay-now">{formatCurrency(depositAmount)}</span></div>
          <div className="deposit-remaining">Còn lại: {formatCurrency(remainingAmount)} — hạn thanh toán đủ trước D-16</div>
        </div>
      ) : (
        <div className="d-flex justify-content-between mb-4 pt-2 tabular-nums" style={{ fontSize: '1rem' }}>
          <span style={{ fontWeight: 800, color: 'var(--cust-text)' }}>Thanh toán ngay:</span>
          <span style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--cust-primary)' }}>
            {formatCurrency(amountToPay)}
          </span>
        </div>
      )}

      <button
        type="submit"
        className="btn btn-primary checkout-btn-submit"
        disabled={submitting || selectedCartItems.length === 0 || !canBook}
      >
        {submitting ? (
          <span className="d-flex align-items-center justify-content-center gap-2">
            <Spinner animation="border" size="sm" />
            <span>Đang xử lý đơn...</span>
          </span>
        ) : !canBook ? (
          'Không thể đặt tour (còn dưới 5 ngày)'
        ) : isDeposit ? (
          `Đặt cọc ${formatCurrency(depositAmount)} ngay`
        ) : (
          'Xác nhận đặt tour'
        )}
      </button>

      <div className="text-center mt-3">
        <Link to="/gio-hang" style={{ fontSize: '13px', color: 'var(--cust-muted)', textDecoration: 'none' }}>
          &larr; Quay lại giỏ hàng
        </Link>
      </div>
    </div>
  );
};

export default CheckoutSummaryCard;
