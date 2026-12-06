import { Calculator } from 'lucide-react';

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

/**
 * Hiển thị bảng tính phí hủy & số tiền hoàn theo chính sách booking.policy.js (II.5 #3–4)
 */
export default function FeeCalculation({ cancellation, liveEstimate }) {
  if (!cancellation) return null;

  const totalAmount = cancellation.order_total_amount ?? liveEstimate?.orderTotalAmount ?? 0;
  const paidAmount = cancellation.paid_amount ?? liveEstimate?.paidAmount ?? 0;
  const policyPercent = cancellation.cancel_fee_percent ?? liveEstimate?.cancelFeePercent ?? 0;
  const policyFee = cancellation.cancel_fee_amount ?? liveEstimate?.cancelFeeAmount ?? 0;
  const estRefund = cancellation.estimated_refund_amount ?? liveEstimate?.refundAmount ?? 0;

  return (
    <div className="card">
      <h3 className="admin-card-title" style={{ marginBottom: '14px' }}>
        <Calculator size={17} className="admin-text-primary" /> Tính Toán Phí Hủy &amp; Hoàn Tiền
      </h3>

      <dl className="admin-dl-grid">
        <dt className="admin-text-muted">Ngày khởi hành</dt>
        <dd style={{ margin: 0 }} className="admin-cell-strong">
          {cancellation.departure_date
            ? new Date(cancellation.departure_date).toLocaleDateString('vi-VN')
            : '-'}
        </dd>

        <dt className="admin-text-muted">Số ngày trước khởi hành</dt>
        <dd style={{ margin: 0 }} className="admin-cell-strong">
          {cancellation.days_before_departure ?? 0} ngày (tại lúc gửi yêu cầu)
        </dd>

        <dt className="admin-text-muted">Tổng giá trị đơn hàng</dt>
        <dd style={{ margin: 0 }} className="admin-cell-strong">
          {formatCurrency(totalAmount)}
        </dd>

        <dt className="admin-text-muted">Khách đã thanh toán</dt>
        <dd style={{ margin: 0 }} className="admin-cell-strong admin-text-success">
          {formatCurrency(paidAmount)}
        </dd>

        <dt className="admin-text-muted">Phí hủy theo chính sách</dt>
        <dd style={{ margin: 0 }} className="admin-price-danger">
          {policyPercent}% ({formatCurrency(policyFee)})
        </dd>

        <dt className="admin-text-muted">Hoàn tiền theo chính sách</dt>
        <dd style={{ margin: 0 }} className="admin-cell-strong admin-text-primary">
          {formatCurrency(estRefund)}
        </dd>

        {cancellation.recommended_fee_percent !== null &&
          cancellation.recommended_fee_percent !== undefined && (
            <>
              <dt className="admin-text-muted">Nhân viên đề xuất (B1)</dt>
              <dd style={{ margin: 0 }} className="admin-cell-strong admin-text-accent">
                Phí {cancellation.recommended_fee_percent}% → Hoàn{' '}
                {formatCurrency(cancellation.recommended_refund_amount)}
              </dd>
            </>
          )}

        {cancellation.approved_refund_amount !== null &&
          cancellation.approved_refund_amount !== undefined && (
            <>
              <dt className="admin-text-muted">Số tiền duyệt hoàn (B2)</dt>
              <dd
                style={{ margin: 0, fontSize: '0.95rem' }}
                className="admin-cell-strong admin-text-success"
              >
                {formatCurrency(cancellation.approved_refund_amount)} (phí{' '}
                {cancellation.approved_fee_percent ?? policyPercent}%)
              </dd>
            </>
          )}
      </dl>
    </div>
  );
}
