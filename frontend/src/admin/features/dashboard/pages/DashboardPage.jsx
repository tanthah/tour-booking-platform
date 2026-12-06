import { useState, useEffect } from 'react';
import { RefreshCw, Calendar, Award } from 'lucide-react';
import {
  AdminPageHeader,
  Can,
  EmptyState,
  ErrorState,
  GlobalAlert,
  LoadingState,
  StatusBadge,
} from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { parseAdminError } from '../../../shared/lib/error-handler';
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
  { key: 'PENDING_PAYMENT', label: 'Chờ thanh toán', tone: 'warning' },
  { key: 'DEPOSIT_CONFIRMED', label: 'Đã cọc 30%', tone: 'info' },
  { key: 'CONFIRMED', label: 'Đã xác nhận', tone: 'primary' },
  { key: 'AWAITING_STAFF', label: 'Chờ nhân viên', tone: 'neutral' },
  { key: 'COMPLETED', label: 'Hoàn thành', tone: 'success' },
  { key: 'CANCELLED', label: 'Đã hủy', tone: 'danger' },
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
  const [rangeError, setRangeError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [summary, setSummary] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);
  const [revenueError, setRevenueError] = useState(null);

  useEffect(() => {
    let active = true;
    const params = {};
    if (fromDate && toDate) {
      if (fromDate > toDate) {
        return undefined;
      }
      params.from = fromDate;
      params.to = toDate;
    } else {
      params.preset = preset;
    }

    const run = async () => {
      setLoading(true);
      setSummaryError(null);
      setRevenueError(null);

      const tasks = [getDashboardSummary(params)];
      if (canViewRevenue) {
        tasks.push(getDashboardRevenue({ ...params, granularity }));
      }

      const [summaryResult, revenueResult] = await Promise.allSettled(tasks);
      if (!active) return;

      if (summaryResult.status === 'fulfilled') {
        setSummary(summaryResult.value?.data || null);
      } else {
        setSummaryError(
          parseAdminError(summaryResult.reason, 'Không thể tải dữ liệu thống kê tổng quan.')
        );
      }

      if (canViewRevenue && revenueResult) {
        if (revenueResult.status === 'fulfilled') {
          setRevenueData(revenueResult.value?.data || null);
        } else {
          setRevenueError(
            parseAdminError(revenueResult.reason, 'Không thể tải dữ liệu biểu đồ doanh thu.')
          );
        }
      } else {
        setRevenueData(null);
      }

      setLoading(false);
    };

    run();
    return () => {
      active = false;
    };
  }, [preset, granularity, fromDate, toDate, canViewRevenue, reloadKey]);

  const handleRefresh = () => setReloadKey((k) => k + 1);

  const handleSelectPreset = (option) => {
    setRangeError('');
    setFromDate('');
    setToDate('');
    setPreset(option.key);
    setGranularity(option.defaultGranularity);
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    if (!fromDate || !toDate) return;
    if (fromDate > toDate) {
      setRangeError('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return;
    }
    setRangeError('');
    handleRefresh();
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
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
            <span>Làm mới</span>
          </button>
        }
      />

      {rangeError && (
        <GlobalAlert
          variant="warning"
          message={rangeError}
          onClose={() => setRangeError('')}
        />
      )}

      {summaryError && summary && (
        <GlobalAlert
          variant="danger"
          title={summaryError.title}
          message={summaryError.message}
          onRetry={handleRefresh}
        />
      )}

      {/* Thanh lọc khoảng thời gian & chu kỳ biểu đồ */}
      <div className="card admin-filter-bar mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Calendar size={16} className="admin-text-muted me-1" aria-hidden="true" />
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

          <form
            onSubmit={handleApplyCustomRange}
            className="d-flex flex-wrap align-items-center gap-2"
          >
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: 145 }}
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (rangeError) setRangeError('');
              }}
              aria-label="Từ ngày"
            />
            <span className="admin-cell-sub">đến</span>
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: 145 }}
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                if (rangeError) setRangeError('');
              }}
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

      {summaryError && !summary && !loading ? (
        <div className="card">
          <ErrorState error={summaryError} onRetry={handleRefresh} />
        </div>
      ) : (
        <>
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

          {/* Biểu đồ doanh thu (lỗi cô lập theo từng widget) */}
          <Can perform={PERMISSIONS.DASHBOARD_REVENUE}>
            <div className="mb-4">
              {revenueError ? (
                <div className="card">
                  <ErrorState compact error={revenueError} onRetry={handleRefresh} />
                </div>
              ) : (
                <RevenueChart data={revenueData} loading={loading} />
              )}
            </div>
          </Can>

          {/* Phân bổ trạng thái đơn & Top tour được đặt nhiều nhất */}
          <div className="row g-3">
            <div className="col-12 col-lg-5">
              <div className="card h-100">
                <h6 className="fw-bold mb-3">Phân bổ đơn hàng trong kỳ</h6>
                <div className="d-flex flex-column gap-2">
                  {ORDER_STATUS_LABELS.map((item) => (
                    <div
                      key={item.key}
                      className="d-flex align-items-center justify-content-between py-2 border-bottom"
                    >
                      <StatusBadge label={item.label} tone={item.tone} />
                      <span className="admin-cell-strong">
                        {loading ? '...' : (statusBreakdown[item.key] ?? 0).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-7">
              <div className="card h-100">
                <div className="admin-row-gap-sm mb-3">
                  <Award size={18} className="admin-text-accent" aria-hidden="true" />
                  <h6 className="fw-bold mb-0">Top 5 Tour được đặt nhiều nhất trong kỳ</h6>
                </div>

                {loading ? (
                  <LoadingState compact message="Đang tải danh sách top tour..." />
                ) : topTours.length === 0 ? (
                  <EmptyState
                    compact
                    title="Chưa có đơn đặt tour nào trong khoảng thời gian đã chọn."
                  />
                ) : (
                  <div className="table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th className="admin-table-th">Tour</th>
                          <th className="admin-table-th text-end">Số đơn</th>
                          <th className="admin-table-th text-end">Số khách</th>
                          {canViewRevenue && (
                            <th className="admin-table-th text-end">Giá trị đặt</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {topTours.map((tour, index) => (
                          <tr key={String(tour.tour_id || index)} className="admin-table-row">
                            <td className="admin-table-td">
                              <div className="admin-cell-strong">{tour.tour_name}</div>
                              {tour.tour_code && (
                                <div className="admin-cell-sub">{tour.tour_code}</div>
                              )}
                            </td>
                            <td className="admin-table-td text-end admin-cell-strong">
                              {(tour.order_count || 0).toLocaleString('vi-VN')}
                            </td>
                            <td className="admin-table-td text-end">
                              {(tour.passenger_count || 0).toLocaleString('vi-VN')}
                            </td>
                            {canViewRevenue && (
                              <td className="admin-table-td text-end fw-semibold text-success">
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
        </>
      )}
    </div>
  );
}
