import { Map } from 'lucide-react';

export default function TourCountCard({ tours, loading }) {
  const total = tours?.total ?? 0;
  const active = tours?.active ?? 0;
  const draft = tours?.draft ?? 0;
  const inactive = tours?.inactive ?? 0;
  const hotCount = tours?.hot_count ?? 0;

  return (
    <div className="card border-0 shadow-sm h-100 rounded-4">
      <div className="card-body p-4 d-flex flex-column justify-content-between">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div>
            <div className="text-muted small fw-semibold text-uppercase">Tour du lịch</div>
            <div className="fs-4 fw-bold text-dark mt-1">
              {loading ? '...' : total.toLocaleString('vi-VN')}
            </div>
          </div>
          <div
            className="rounded-3 d-flex align-items-center justify-content-center"
            style={{
              width: 44,
              height: 44,
              backgroundColor: 'var(--admin-purple-soft)',
              color: 'var(--admin-purple)',
            }}
          >
            <Map size={22} />
          </div>
        </div>

        <div className="d-flex flex-column gap-1 small">
          <div className="d-flex justify-content-between text-muted">
            <span>Đang mở bán (ACTIVE):</span>
            <span className="fw-semibold text-success">{loading ? '...' : active.toLocaleString('vi-VN')}</span>
          </div>
          <div className="d-flex justify-content-between text-muted">
            <span>Nháp / Tạm ẩn:</span>
            <span className="fw-semibold text-dark">
              {loading ? '...' : `${draft.toLocaleString('vi-VN')} / ${inactive.toLocaleString('vi-VN')}`}
            </span>
          </div>
          <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between">
            <span className="text-muted">Tour nổi bật (Hot)</span>
            <span className="badge rounded-pill bg-warning-subtle text-warning-emphasis">
              {loading ? '...' : hotCount.toLocaleString('vi-VN')} tour
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
