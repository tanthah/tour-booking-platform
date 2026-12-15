import { ShoppingBag, TrendingUp, TrendingDown } from 'lucide-react';

export default function OrderCountCard({ orders, loading }) {
  const totalInPeriod = orders?.total_in_period ?? 0;
  const totalAllTime = orders?.total_all_time ?? 0;
  const paidInPeriod = orders?.paid_in_period ?? 0;
  const cancelled = orders?.by_status?.CANCELLED ?? 0;
  const growth = orders?.growth_percent ?? 0;
  const isPositive = growth >= 0;

  return (
    <div className="card border-0 shadow-sm h-100 rounded-4">
      <div className="card-body p-4 d-flex flex-column justify-content-between">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <div className="text-muted small fw-semibold text-uppercase">Đơn đặt tour</div>
            <div className="fs-4 fw-bold text-dark mt-1">
              {loading ? '...' : totalInPeriod.toLocaleString('vi-VN')}
            </div>
          </div>
          <div
            className="rounded-3 d-flex align-items-center justify-content-center"
            style={{
              width: 44,
              height: 44,
              backgroundColor: 'var(--admin-primary-soft)',
              color: 'var(--admin-primary-hover)',
            }}
          >
            <ShoppingBag size={22} />
          </div>
        </div>

        <div className="d-flex flex-column gap-1 small">
          <div className="d-flex justify-content-between text-muted">
            <span>Đã thanh toán / cọc:</span>
            <span className="fw-semibold text-success">{loading ? '...' : paidInPeriod.toLocaleString('vi-VN')}</span>
          </div>
          <div className="d-flex justify-content-between text-muted">
            <span>Đã hủy / Tổng lũy kế:</span>
            <span className="fw-semibold text-dark">
              {loading ? '...' : `${cancelled.toLocaleString('vi-VN')} / ${totalAllTime.toLocaleString('vi-VN')}`}
            </span>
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
