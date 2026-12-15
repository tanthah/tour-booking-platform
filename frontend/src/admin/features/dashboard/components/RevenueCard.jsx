import { DollarSign, TrendingUp, TrendingDown } from 'lucide-react';

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0))} đ`;
}

export default function RevenueCard({ revenue, loading }) {
  const net = revenue?.net_revenue ?? 0;
  const gross = revenue?.gross_revenue ?? 0;
  const refunded = revenue?.refunded_amount ?? 0;
  const growth = revenue?.growth_percent ?? 0;
  const isPositive = growth >= 0;

  return (
    <div className="card border-0 shadow-sm h-100 rounded-4">
      <div className="card-body p-4 d-flex flex-column justify-content-between">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <div className="text-muted small fw-semibold text-uppercase">Doanh thu thuần</div>
            <div className="fs-4 fw-bold text-dark mt-1">
              {loading ? '...' : formatVnd(net)}
            </div>
          </div>
          <div
            className="rounded-3 d-flex align-items-center justify-content-center"
            style={{
              width: 44,
              height: 44,
              backgroundColor: 'var(--admin-success-soft)',
              color: 'var(--admin-success-hover)',
            }}
          >
            <DollarSign size={22} />
          </div>
        </div>

        <div className="d-flex flex-column gap-1 small">
          <div className="d-flex justify-content-between text-muted">
            <span>Tổng thu:</span>
            <span className="fw-semibold text-dark">{loading ? '...' : formatVnd(gross)}</span>
          </div>
          <div className="d-flex justify-content-between text-muted">
            <span>Đã hoàn tiền:</span>
            <span className="fw-semibold text-danger">{loading ? '...' : formatVnd(refunded)}</span>
          </div>
          <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between">
            <span className="text-muted">So với kỳ trước</span>
            <span
              className={`badge rounded-pill d-inline-flex align-items-center gap-1 ${
                isPositive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'
              }`}
            >
              {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {isPositive ? `+${growth}%` : `${growth}%`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
