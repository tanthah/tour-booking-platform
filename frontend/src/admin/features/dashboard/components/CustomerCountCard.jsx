import { Users, TrendingUp, TrendingDown } from 'lucide-react';

export default function CustomerCountCard({ customers, loading }) {
  const total = customers?.total ?? 0;
  const active = customers?.active ?? 0;
  const newInPeriod = customers?.new_in_period ?? 0;
  const growth = customers?.growth_percent ?? 0;
  const isPositive = growth >= 0;

  return (
    <div className="card border-0 shadow-sm h-100 rounded-4">
      <div className="card-body p-4 d-flex flex-column justify-content-between">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <div className="text-muted small fw-semibold text-uppercase">Khách hàng</div>
            <div className="fs-4 fw-bold text-dark mt-1">
              {loading ? '...' : total.toLocaleString('vi-VN')}
            </div>
          </div>
          <div
            className="rounded-3 d-flex align-items-center justify-content-center"
            style={{
              width: 44,
              height: 44,
              backgroundColor: 'var(--admin-accent-soft)',
              color: 'var(--admin-accent)',
            }}
          >
            <Users size={22} />
          </div>
        </div>

        <div className="d-flex flex-column gap-1 small">
          <div className="d-flex justify-content-between text-muted">
            <span>Khách mới trong kỳ:</span>
            <span className="fw-semibold text-primary">
              {loading ? '...' : `+${newInPeriod.toLocaleString('vi-VN')}`}
            </span>
          </div>
          <div className="d-flex justify-content-between text-muted">
            <span>Đang hoạt động:</span>
            <span className="fw-semibold text-dark">{loading ? '...' : active.toLocaleString('vi-VN')}</span>
          </div>
          <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between">
            <span className="text-muted">Khách mới vs kỳ trước</span>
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
