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
          color: '#0f172a',
        }}
      >
        <Calculator size={17} color="#ea580c" /> Tính Toán Phí Hủy &amp; Hoàn Tiền
      </h3>

      <dl
        style={{
          display: 'grid',
          gridTemplateColumns: '175px 1fr',
          rowGap: '8px',
          margin: 0,
          fontSize: '13.5px',
        }}
      >
        <dt style={{ color: '#64748b' }}>Ngày khởi hành</dt>
        <dd style={{ margin: 0, fontWeight: 600 }}>
          {cancellation.departure_date
            ? new Date(cancellation.departure_date).toLocaleDateString('vi-VN')
            : '-'}
        </dd>

        <dt style={{ color: '#64748b' }}>Số ngày trước khởi hành</dt>
        <dd style={{ margin: 0, fontWeight: 600 }}>
          {cancellation.days_before_departure ?? 0} ngày (tại lúc gửi yêu cầu)
        </dd>

        <dt style={{ color: '#64748b' }}>Tổng giá trị đơn hàng</dt>
        <dd style={{ margin: 0, fontWeight: 600 }}>{formatCurrency(totalAmount)}</dd>

        <dt style={{ color: '#64748b' }}>Khách đã thanh toán</dt>
        <dd style={{ margin: 0, fontWeight: 700, color: '#15803d' }}>
          {formatCurrency(paidAmount)}
        </dd>

        <dt style={{ color: '#64748b' }}>Phí hủy theo chính sách</dt>
        <dd style={{ margin: 0, fontWeight: 700, color: '#dc2626' }}>
          {policyPercent}% ({formatCurrency(policyFee)})
        </dd>

        <dt style={{ color: '#64748b' }}>Hoàn tiền theo chính sách</dt>
        <dd style={{ margin: 0, fontWeight: 700, color: '#0369a1' }}>
          {formatCurrency(estRefund)}
        </dd>

        {cancellation.recommended_fee_percent !== null &&
          cancellation.recommended_fee_percent !== undefined && (
            <>
              <dt style={{ color: '#64748b' }}>Nhân viên đề xuất (B1)</dt>
              <dd style={{ margin: 0, fontWeight: 700, color: '#7c3aed' }}>
                Phí {cancellation.recommended_fee_percent}% → Hoàn{' '}
                {formatCurrency(cancellation.recommended_refund_amount)}
              </dd>
            </>
          )}

        {cancellation.approved_refund_amount !== null &&
          cancellation.approved_refund_amount !== undefined && (
            <>
              <dt style={{ color: '#64748b' }}>Số tiền duyệt hoàn (B2)</dt>
              <dd style={{ margin: 0, fontWeight: 800, color: '#15803d', fontSize: '15px' }}>
                {formatCurrency(cancellation.approved_refund_amount)} (phí{' '}
                {cancellation.approved_fee_percent ?? policyPercent}%)
              </dd>
            </>
          )}
      </dl>
    </div>
  );
}
