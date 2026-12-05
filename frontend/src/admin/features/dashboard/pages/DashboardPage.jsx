import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Calendar, Award } from 'lucide-react';
import { AdminPageHeader } from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { usePermission } from '../../../shared/hooks/usePermission';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { getDashboardSummary, getDashboardRevenue } from '../api/dashboard.api';
import RevenueCard from '../components/RevenueCard';
import OrderCountCard from '../components/OrderCountCard';
import CustomerCountCard from '../components/CustomerCountCard';
import TourCountCard from '../components/TourCountCard';
import RevenueChart from '../components/RevenueChart';

const PRESET_OPTIONS = [
  { key: '7d', label: '7 ngày', defaultGranularity: 'day' },
  { key: '30d', label: '30 ngày', defaultGranularity: 'day' },
  { key: 'month', label: 'Tháng này', defaultGranularity: 'day' },
  { key: '12m', label: '12 tháng', defaultGranularity: 'month' },
];

const ORDER_STATUS_LABELS = [
  { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán', badge: 'bg-warning-subtle text-warning-emphasis' },
  { key: 'DEPOSIT_CONFIRMED', label: 'Đã cọc 30%', badge: 'bg-info-subtle text-info-emphasis' },
  { key: 'CONFIRMED', label: 'Đã xác nhận', badge: 'bg-primary-subtle text-primary' },
  { key: 'AWAITING_STAFF', label: 'Chờ nhân viên', badge: 'bg-secondary-subtle text-secondary' },
  { key: 'COMPLETED', label: 'Hoàn thành', badge: 'bg-success-subtle text-success' },
  { key: 'CANCELLED', label: 'Đã hủy', badge: 'bg-danger-subtle text-danger' },
];

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0))} ₫`;
}

export default function DashboardPage() {
  const { hasPerm } = usePermission();
  const canViewRevenue = hasPerm(PERMISSIONS.DASHBOARD_REVENUE);

  const [preset, setPreset] = useState('30d');
  const [granularity, setGranularity] = useState('day');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [summary, setSummary] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');

    const params = {};
    if (fromDate && toDate) {
      params.from = fromDate;
      params.to = toDate;
    } else {
      params.preset = preset;
    }

    try {
      const requests = [getDashboardSummary(params)];
      if (canViewRevenue) {
        requests.push(getDashboardRevenue({ ...params, granularity }));
      }

      const [summaryRes, revenueRes] = await Promise.all(requests);
      setSummary(summaryRes?.data || null);
      setRevenueData(canViewRevenue ? revenueRes?.data || null : null);
    } catch (err) {
      setError(err?.message || 'Không thể tải dữ liệu thống kê tổng quan.');
    } finally {
      setLoading(false);
    }
  }, [preset, granularity, fromDate, toDate, canViewRevenue]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSelectPreset = (option) => {
    setFromDate('');
    setToDate('');
    setPreset(option.key);
    setGranularity(option.defaultGranularity);
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    if (!fromDate || !toDate) return;
    if (fromDate > toDate) {
      setError('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return;
    }
    loadDashboard();
  };

  const statusBreakdown = summary?.orders?.by_status || {};
  const topTours = summary?.tours?.top_tours || [];

  return (
    <div className="container-fluid px-0">
      <AdminPageHeader
        title="Thống kê tổng quan"
        subtitle="Theo dõi hiệu quả kinh doanh, đơn đặt tour, khách hàng và danh mục tour"
        actions={
          <button
            type="button"
            className="btn btn-outline-secondary d-inline-flex align-items-center gap-2"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Làm mới
          </button>
        }
      />

      {/* Thanh lọc khoảng thời gian & chu kỳ biểu đồ */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body py-3 px-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Calendar size={16} className="text-muted me-1" />
            {PRESET_OPTIONS.map((opt) => {
              const active = !fromDate && !toDate && preset === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  className={`btn btn-sm rounded-pill ${
                    active ? 'btn-primary' : 'btn-outline-secondary'
                  }`}
                  onClick={() => handleSelectPreset(opt)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleApplyCustomRange} className="d-flex flex-wrap align-items-center gap-2">
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: 145 }}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Từ ngày"
            />
            <span className="text-muted small">đến</span>
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: 145 }}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Đến ngày"
            />
            <Can perform={PERMISSIONS.DASHBOARD_REVENUE}>
              <select
                className="form-select form-select-sm"
                style={{ width: 130 }}
                value={granularity}
                onChange={(e) => setGranularity(e.target.value)}
                aria-label="Chu kỳ biểu đồ"
              >
                <option value="day">Theo ngày</option>
                <option value="month">Theo tháng</option>
              </select>
            </Can>
          </form>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger rounded-3 mb-4" role="alert">
          {error}
        </div>
      )}

      {/* 4 thẻ KPI tổng quan */}
      <div className="row g-3 mb-4">
        <Can perform={PERMISSIONS.DASHBOARD_REVENUE}>
          <div className="col-12 col-sm-6 col-xl-3">
            <RevenueCard revenue={summary?.revenue} loading={loading} />
          </div>
        </Can>
        <div className={`col-12 col-sm-6 ${canViewRevenue ? 'col-xl-3' : 'col-xl-4'}`}>
          <OrderCountCard orders={summary?.orders} loading={loading} />
        </div>
        <div className={`col-12 col-sm-6 ${canViewRevenue ? 'col-xl-3' : 'col-xl-4'}`}>
          <CustomerCountCard customers={summary?.customers} loading={loading} />
        </div>
        <div className={`col-12 col-sm-6 ${canViewRevenue ? 'col-xl-3' : 'col-xl-4'}`}>
          <TourCountCard tours={summary?.tours} loading={loading} />
        </div>
      </div>

      {/* Biểu đồ doanh thu (chỉ hiển thị với tài khoản có quyền dashboard.revenue) */}
      <Can perform={PERMISSIONS.DASHBOARD_REVENUE}>
        <div className="mb-4">
          <RevenueChart data={revenueData} loading={loading} />
        </div>
      </Can>

      {/* Phân bổ trạng thái đơn & Top tour được đặt nhiều nhất */}
      <div className="row g-3">
        <div className="col-12 col-lg-5">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <h6 className="fw-bold text-dark mb-3">Phân bổ đơn hàng trong kỳ</h6>
              <div className="d-flex flex-column gap-2">
                {ORDER_STATUS_LABELS.map((item) => (
                  <div
                    key={item.key}
                    className="d-flex align-items-center justify-content-between py-2 border-bottom"
                  >
                    <span className={`badge rounded-pill ${item.badge}`}>{item.label}</span>
                    <span className="fw-bold text-dark">
                      {loading ? '...' : (statusBreakdown[item.key] ?? 0).toLocaleString('vi-VN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Award size={18} className="text-warning" />
                <h6 className="fw-bold text-dark mb-0">Top 5 Tour được đặt nhiều nhất trong kỳ</h6>
              </div>

              {loading ? (
                <div className="text-muted py-4 text-center">Đang tải...</div>
              ) : topTours.length === 0 ? (
                <div className="text-muted py-4 text-center">
                  Chưa có đơn đặt tour nào trong khoảng thời gian đã chọn.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Tour</th>
                        <th className="text-end">Số đơn</th>
                        <th className="text-end">Số khách</th>
                        {canViewRevenue && <th className="text-end">Giá trị đặt</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {topTours.map((tour, index) => (
                        <tr key={String(tour.tour_id || index)}>
                          <td>
                            <div className="fw-semibold text-dark">{tour.tour_name}</div>
                            {tour.tour_code && (
                              <small className="text-muted">{tour.tour_code}</small>
                            )}
                          </td>
                          <td className="text-end fw-semibold">
                            {(tour.order_count || 0).toLocaleString('vi-VN')}
                          </td>
                          <td className="text-end">
                            {(tour.passenger_count || 0).toLocaleString('vi-VN')}
                          </td>
                          {canViewRevenue && (
                            <td className="text-end fw-semibold text-success">
                              {formatVnd(tour.revenue)}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
