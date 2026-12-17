import { AlertTriangle } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';

/**
 * PaymentMethodSection — Chọn mức thanh toán & phương thức thanh toán
 * Mức thanh toán: Đặt cọc 30% trước hoặc Thanh toán toàn bộ 100%
 * Phương thức: Cổng thanh toán ZaloPay (QR động / Ví ZaloPay), Thanh toán tại quầy
 */

const PAYMENT_METHODS = [
  {
    id: 'ZALOPAY',
    label: 'Cổng thanh toán ZaloPay (Mã QR động / Ví ZaloPay)',
    desc: 'Quét mã QR ZaloPay động trực tiếp trên website hoặc thanh toán qua ứng dụng ZaloPay.',
    badge: 'Khuyên dùng',
    badgeTone: 'primary',
  },
  {
    id: 'COUNTER',
    label: 'Thanh toán tại quầy',
    desc: 'Bạn thanh toán trực tiếp tại văn phòng công ty trước ngày khởi hành.',
    badge: 'Trực tiếp',
    badgeTone: 'neutral',
  },
];

const PaymentMethodSection = ({
  paymentType,
  onPaymentTypeChange,
  paymentMethod,
  onChange,
  totalAmount,
  depositEligibility = { canBook: true, allowed: true, daysRemaining: null, paymentDeadline: null, reason: '' },
}) => {
  const isDepositAllowed = depositEligibility?.allowed !== false;
  const isDepositSelected = paymentType === 'DEPOSIT_30' || paymentType === 'DEPOSIT';
  const depositAmount = Math.ceil((totalAmount || 0) * 0.3);
  const remainingAmount = (totalAmount || 0) - depositAmount;

  return (
    <>
      {/* ===== Section 3: Mức Thanh Toán ===== */}
      <div className="checkout-card">
        <h2 className="checkout-card-title">
          <span className="checkout-card-step-num">3</span>
          Chọn Mức Thanh Toán
        </h2>
        <p style={{ fontSize: '13px', color: '#64748b', marginTop: '-10px', marginBottom: '18px' }}>
          Chọn hình thức thanh toán phù hợp với nhu cầu của bạn.
        </p>

        {/* Cọc trước 30% */}
        <div
          className={`payment-level-card${isDepositSelected ? ' selected' : ''}${!isDepositAllowed ? ' disabled' : ''}`}
          onClick={() => isDepositAllowed && onPaymentTypeChange('DEPOSIT_30')}
          role="button"
          tabIndex={isDepositAllowed ? 0 : -1}
          onKeyDown={(e) => isDepositAllowed && e.key === 'Enter' && onPaymentTypeChange('DEPOSIT_30')}
        >
          <input
            type="radio"
            name="payment_type"
            className="payment-method-radio"
            checked={isDepositSelected}
            onChange={() => isDepositAllowed && onPaymentTypeChange('DEPOSIT_30')}
            disabled={!isDepositAllowed}
          />
          <div className="payment-level-content">
            <div className="d-flex align-items-center flex-wrap gap-2 mb-1" style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--cust-text)' }}>
              <span>Đặt cọc trước 30%</span>
              {!isDepositAllowed ? (
                <StatusBadge tone="danger" variant="tag">Không áp dụng</StatusBadge>
              ) : depositEligibility?.daysRemaining !== null ? (
                <StatusBadge tone="neutral" variant="tag">Khởi hành sau {depositEligibility.daysRemaining} ngày</StatusBadge>
              ) : null}
            </div>
            <div className="payment-level-amount-line">
              Thanh toán ngay:&nbsp;
              <strong style={{ color: !isDepositAllowed ? 'var(--cust-muted-light)' : 'var(--cust-primary)', fontSize: '1rem' }}>
                {formatCurrency(depositAmount)}
              </strong>
            </div>
            <div className="payment-level-note tabular-nums">
              Còn lại {formatCurrency(remainingAmount)}
              {depositEligibility?.paymentDeadline ? (
                <span> — hạn thanh toán đủ 100%: <strong style={{ color: 'var(--cust-primary-text)' }}>{formatDate(depositEligibility.paymentDeadline)}</strong> (ngày D-16)</span>
              ) : (
                ' — thanh toán đủ trước D-16'
              )}
              {isDepositAllowed && (
                <div className="mt-1" style={{ fontSize: '0.78rem', color: 'var(--cust-muted)' }}>
                  Lưu ý: Nếu quá hạn D-16 chưa thanh toán đủ và đơn bị hủy, phí hủy theo chính sách là từ 50% tổng giá trị đơn (cao hơn tiền cọc 30%), nên tiền hoàn lại sẽ là 0 đ.
                </div>
              )}
            </div>

            {!isDepositAllowed && (
              <div
                className="d-flex align-items-start gap-2 mt-2"
                style={{
                  padding: '10px 12px',
                  backgroundColor: 'var(--cust-danger-soft)',
                  border: '1px solid var(--cust-danger-border)',
                  borderRadius: 'var(--cust-radius-md)',
                  fontSize: '0.8125rem',
                  color: 'var(--cust-danger-text)',
                  lineHeight: 1.5,
                }}
              >
                <AlertTriangle size={15} className="flex-shrink-0 mt-1" aria-hidden="true" />
                <span>
                  <strong>Lưu ý:</strong> {depositEligibility?.reason || 'Tour khởi hành trong vòng 18 ngày tới, vui lòng thanh toán toàn bộ 100% để bộ phận điều hành kịp xuất vé và gửi danh sách bảo hiểm du lịch.'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Thanh toán toàn bộ 100% */}
        <div
          className={`payment-level-card${paymentType === 'FULL' ? ' selected' : ''}`}
          onClick={() => onPaymentTypeChange('FULL')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onPaymentTypeChange('FULL')}
        >
          <input
            type="radio"
            name="payment_type"
            className="payment-method-radio"
            checked={paymentType === 'FULL'}
            onChange={() => onPaymentTypeChange('FULL')}
          />
          <div className="payment-level-content">
            <div className="d-flex align-items-center flex-wrap gap-2 mb-1" style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--cust-text)' }}>
              <span>Thanh toán toàn bộ 100%</span>
              <StatusBadge tone="success" variant="tag">Xác nhận ngay</StatusBadge>
            </div>
            <div className="payment-level-amount-line">
              Thanh toán ngay:&nbsp;
              <strong style={{ color: 'var(--cust-primary)', fontSize: '1rem' }}>
                {formatCurrency(totalAmount || 0)}
              </strong>
            </div>
            <div className="payment-level-note">
              Đơn hàng được xác nhận ngay sau khi thanh toán thành công.
            </div>
          </div>
        </div>
      </div>

      {/* ===== Section 4: Phương Thức Thanh Toán ===== */}
      <div className="checkout-card">
        <h2 className="checkout-card-title">
          <span className="checkout-card-step-num">4</span>
          Chọn phương thức thanh toán
        </h2>

        {PAYMENT_METHODS.map((method) => (
          <div
            key={method.id}
            className={`payment-method-card${paymentMethod === method.id ? ' selected' : ''}`}
            onClick={() => onChange(method.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onChange(method.id)}
          >
            <input
              type="radio"
              name="payment_method"
              className="payment-method-radio"
              checked={paymentMethod === method.id}
              onChange={() => onChange(method.id)}
            />
            <div>
              <div className="d-flex align-items-center flex-wrap gap-2" style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--cust-text)' }}>
                <span>{method.label}</span>
                {method.badge && (
                  <StatusBadge tone={method.badgeTone} variant="tag">{method.badge}</StatusBadge>
                )}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--cust-muted)', marginTop: '3px' }}>
                {method.desc}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default PaymentMethodSection;
