import { useState } from 'react';
import { Card, Button, ProgressBar } from 'react-bootstrap';
import { Check, Copy, ArrowRight } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';

/**
 * CouponCard Component - Thẻ hiển thị thông tin từng mã giảm giá (Voucher)
 * Phong cách vé du lịch hiện đại, màu sắc hài hòa, hỗ trợ sao chép nhanh
 */
const CouponCard = ({ coupon, onCopied, onUseNow }) => {
  const [copied, setCopied] = useState(false);

  const {
    code = '',
    description = '',
    discount_percent = 0,
    max_discount_amount = null,
    min_order_amount = null,
    end_at,
    usage_limit = null,
    used_count = 0,
    user_target = 'ALL',
    applies_to = 'ALL',
    applicable_categories = [],
    applicable_seasons = [],
  } = coupon || {};

  // Sao chép mã vào clipboard
  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = code;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      if (onCopied) onCopied(code);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Không thể sao chép mã:', err);
    }
  };

  // Tính số lượt còn lại
  const remainingUsages = usage_limit !== null ? Math.max(0, usage_limit - used_count) : null;
  const usageRatio = usage_limit ? Math.min(100, Math.round((used_count / usage_limit) * 100)) : null;

  return (
    <Card className="cust-card cust-card-interactive h-100 position-relative overflow-hidden">
      {/* Dải nhấn màu cam thương hiệu phía trên */}
      <div style={{ height: '5px', backgroundColor: 'var(--cust-primary)' }} />

      <Card.Body className="p-3 d-flex flex-column justify-content-between">
        <div>
          {/* Header thẻ: Badge % giảm & Hạn dùng */}
          <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
            <div className="d-flex align-items-center gap-1 flex-wrap">
              <StatusBadge tone="primary" variant="tag">
                Giảm {discount_percent}%
              </StatusBadge>
              {user_target === 'NEW_USER' && (
                <StatusBadge tone="success" variant="tag">
                  Khách mới
                </StatusBadge>
              )}
              {applies_to === 'CATEGORY' && (
                <StatusBadge tone="info" variant="tag">
                  {applicable_categories.includes('DOMESTIC') ? 'Trong nước' : 'Nước ngoài'}
                </StatusBadge>
              )}
              {applies_to === 'SEASON' && (
                <StatusBadge tone="warning" variant="tag">
                  Mùa {applicable_seasons.join('/')}
                </StatusBadge>
              )}
            </div>

            <span className="text-muted tabular-nums flex-shrink-0" style={{ fontSize: '0.75rem' }}>
              HSD: {formatDate(end_at)}
            </span>
          </div>

          {/* Hộp hiển thị Mã Code & Nút Copy */}
          <div
            className="d-flex align-items-center justify-content-between p-2 px-3 mb-3"
            style={{
              backgroundColor: 'var(--cust-primary-soft)',
              borderRadius: 'var(--cust-radius-sm)',
              border: '1.5px dashed var(--cust-primary)',
            }}
          >
            <div>
              <div className="text-muted" style={{ fontSize: '0.6875rem', fontWeight: 600 }}>
                Mã giảm giá
              </div>
              <div
                className="fw-bold"
                style={{
                  fontFamily: 'var(--cust-font-mono)',
                  fontSize: '1.0625rem',
                  color: 'var(--cust-primary-text)',
                  letterSpacing: '0.06em',
                }}
              >
                {code}
              </div>
            </div>

            <Button
              variant={copied ? 'success' : 'outline-primary'}
              size="sm"
              onClick={handleCopyCode}
              className="d-inline-flex align-items-center gap-1 fw-semibold"
            >
              {copied ? (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>Đã chép</span>
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" />
                  <span>Sao chép</span>
                </>
              )}
            </Button>
          </div>

          {/* Mô tả coupon */}
          {description && (
            <p
              className="mb-3 line-clamp-2"
              style={{
                fontSize: '0.8125rem',
                lineHeight: 1.5,
                minHeight: '38px',
                color: 'var(--cust-text-secondary)',
              }}
            >
              {description}
            </p>
          )}

          {/* Điều kiện áp dụng */}
          <div
            className="p-2 px-3 mb-3 rounded-2"
            style={{
              backgroundColor: 'var(--cust-surface-subtle)',
              fontSize: '0.75rem',
              color: 'var(--cust-text-secondary)',
            }}
          >
            <div className="d-flex justify-content-between mb-1">
              <span>Đơn tối thiểu:</span>
              <strong className="tabular-nums" style={{ color: 'var(--cust-text)' }}>
                {min_order_amount ? formatCurrency(min_order_amount) : 'Không giới hạn'}
              </strong>
            </div>

            <div className="d-flex justify-content-between">
              <span>Giảm tối đa:</span>
              <strong className="tabular-nums" style={{ color: 'var(--cust-text)' }}>
                {max_discount_amount ? formatCurrency(max_discount_amount) : 'Không giới hạn'}
              </strong>
            </div>
          </div>

          {/* Thanh hiển thị tiến độ lượt sử dụng (nếu có giới hạn) */}
          {usage_limit !== null && (
            <div className="mb-3">
              <div className="d-flex justify-content-between align-items-center mb-1" style={{ fontSize: '0.75rem' }}>
                <span className="text-muted tabular-nums">Đã dùng: {used_count}/{usage_limit}</span>
                <span
                  className="fw-semibold tabular-nums"
                  style={{ color: remainingUsages <= 10 ? 'var(--cust-danger)' : 'var(--cust-primary-text)' }}
                >
                  Còn {remainingUsages} lượt
                </span>
              </div>
              <ProgressBar
                now={usageRatio}
                style={{ height: '6px', borderRadius: 'var(--cust-radius-full)' }}
                variant={usageRatio >= 85 ? 'danger' : 'warning'}
              />
            </div>
          )}
        </div>

        {/* Nút Dùng ngay */}
        <Button
          variant="primary"
          size="sm"
          className="w-100 mt-auto d-inline-flex align-items-center justify-content-center gap-2 py-2"
          onClick={() => {
            handleCopyCode();
            if (onUseNow) onUseNow(code);
          }}
        >
          <span>Lấy mã & xem tour áp dụng</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Button>
      </Card.Body>
    </Card>
  );
};

export default CouponCard;
