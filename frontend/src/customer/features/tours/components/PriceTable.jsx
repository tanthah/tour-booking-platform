import { formatCurrency } from '../../../shared/utils/formatters';

/**
 * PriceTable — Bảng giá chi tiết theo từng đối tượng hành khách (Người lớn / Trẻ em / Em bé).
 */
const PriceTable = ({ unitPrice, originalPrice, discountPercent = 0, childPrice, babyPrice }) => (
  <div className="mb-4">
    <h3 className="tour-section-heading mb-3">
      Bảng giá tham khảo theo hành khách
    </h3>
    <div className="table-responsive">
      <table className="table table-bordered align-middle mb-0" style={{ fontSize: '0.875rem' }}>
        <thead className="table-light">
          <tr>
            <th>Đối tượng</th>
            <th>Độ tuổi áp dụng</th>
            <th className="text-end">Đơn giá</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          <tr>
            <td className="fw-semibold">Người lớn</td>
            <td className="text-muted">Từ 12 tuổi trở lên</td>
            <td className="text-end fw-bold" style={{ color: 'var(--cust-primary)' }}>
              {formatCurrency(unitPrice)}
              {discountPercent > 0 && originalPrice > unitPrice && (
                <span
                  className="ms-2 text-muted text-decoration-line-through fw-normal"
                  style={{ fontSize: '0.75rem' }}
                >
                  {formatCurrency(originalPrice)}
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="fw-semibold">Trẻ em</td>
            <td className="text-muted">Từ 5 đến dưới 12 tuổi</td>
            <td className="text-end fw-semibold text-dark">{formatCurrency(childPrice)}</td>
          </tr>
          <tr>
            <td className="fw-semibold">Em bé</td>
            <td className="text-muted">Dưới 5 tuổi</td>
            <td className="text-end fw-semibold text-dark">{formatCurrency(babyPrice)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
);

export default PriceTable;
