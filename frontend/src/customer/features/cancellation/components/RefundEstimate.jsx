import { formatCurrency } from '../../../shared/utils/formatters';

const CANCEL_POLICY_TIERS = [
  { label: 'Trước > 20 ngày', percent: 3, match: (d) => d > 20 },
  { label: 'Trước 16 – 20 ngày', percent: 25, match: (d) => d >= 16 && d <= 20 },
  { label: 'Trước 11 – 15 ngày', percent: 50, match: (d) => d >= 11 && d <= 15 },
  { label: 'Trước 6 – 10 ngày', percent: 75, match: (d) => d >= 6 && d <= 10 },
  { label: 'Trong vòng ≤ 5 ngày', percent: 100, match: (d) => d <= 5 },
];

/**
 * Bảng ước tính phí hủy & số tiền hoàn dự kiến theo mốc ngày khởi hành (I.6 #6)
 */
const RefundEstimate = ({ estimate }) => {
  const diffDays = Number(estimate?.diffDays ?? estimate?.daysBeforeDeparture ?? 0);
  const feePercent = Number(estimate?.feePercent ?? estimate?.cancelFeePercent ?? 100);
  const feeAmount = Number(estimate?.feeAmount ?? estimate?.cancelFeeAmount ?? 0);
  const refundAmount = Number(estimate?.refundAmount ?? 0);
  const paidAmount = Number(estimate?.paidAmount ?? 0);

  return (
    <div>
      <p className="mb-2" style={{ fontSize: '14px', color: '#334155' }}>
        Tour khởi hành sau <strong>{diffDays} ngày</strong>. Mức phí hủy theo chính sách:
      </p>

      <div
        className="rounded mb-3 p-3"
        style={{ background: '#fef2f2', border: '1px solid #fecaca', fontSize: '13.5px' }}
      >
        <div className="d-flex justify-content-between mb-1">
          <span>Số tiền bạn đã thanh toán:</span>
          <strong>{formatCurrency(paidAmount)}</strong>
        </div>
        <div className="d-flex justify-content-between mb-1">
          <span>Phí hủy dự kiến ({feePercent}%):</span>
          <strong style={{ color: '#dc2626' }}>-{formatCurrency(feeAmount)}</strong>
        </div>
        <div
          className="d-flex justify-content-between pt-2 mt-2"
          style={{ borderTop: '1px dashed #fca5a5' }}
        >
          <span style={{ fontWeight: 700 }}>Số tiền hoàn dự kiến:</span>
          <strong style={{ color: '#16a34a', fontSize: '16px' }}>
            {formatCurrency(refundAmount)}
          </strong>
        </div>
        {paidAmount > 0 && refundAmount === 0 && (
          <div className="mt-2" style={{ fontSize: '12px', color: '#991b1b' }}>
            Do phí hủy theo chính sách ({feePercent}% tổng giá trị đơn) lớn hơn hoặc bằng số tiền đã thanh toán nên số tiền hoàn dự kiến là 0 đ.
          </div>
        )}
      </div>

      <div className="mb-3">
        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
          Bảng mức phí hủy áp dụng:
        </div>
        <div className="table-responsive">
          <table className="table table-sm table-bordered mb-0" style={{ fontSize: '12.5px' }}>
            <thead className="table-light">
              <tr>
                <th>Thời điểm hủy trước khởi hành</th>
                <th className="text-end">Phí hủy</th>
              </tr>
            </thead>
            <tbody>
              {CANCEL_POLICY_TIERS.map((tier) => {
                const isCurrent = tier.match(diffDays);
                return (
                  <tr
                    key={tier.label}
                    style={{
                      background: isCurrent ? '#fff7ed' : 'transparent',
                      fontWeight: isCurrent ? 700 : 400,
                      color: isCurrent ? '#c2410c' : '#334155',
                    }}
                  >
                    <td>
                      {tier.label} {isCurrent && '← Mức hiện tại'}
                    </td>
                    <td className="text-end">{tier.percent}% giá tour</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RefundEstimate;
