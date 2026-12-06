import { useState, useEffect } from 'react';
import {
  TrendingUp,
  CheckCircle,
  Clock,
  Layers,
  DollarSign,
  Flame,
  Package,
} from 'lucide-react';
import promotionsApi from '../api/promotions.api';
import {
  AdminModal,
  StatCard,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

/**
 * CouponReportModal — Báo cáo & Thống kê Chiến dịch Khuyến mãi
 */
function CouponReportModal({ show = true, onClose }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!show) return;
    let active = true;
    async function loadReport() {
      try {
        setLoading(true);
        setError(null);
        const res = await promotionsApi.getCouponReport();
        if (!active) return;
        const data = res?.data || res;
        setReport(data);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Lỗi khi tải báo cáo thống kê').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReport();
    return () => {
      active = false;
    };
  }, [show, reloadKey]);

  const summary = report?.summary || {};
  const topCoupons = report?.top_coupons || [];
  const batchStats = report?.batch_stats || [];

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="lg"
      title={
        <span className="admin-row-gap-sm">
          <TrendingUp size={20} className="admin-text-accent" />
          <span>Báo cáo hiệu quả chiến dịch Coupon</span>
        </span>
      }
      subtitle="Số liệu tổng hợp lượt dùng, doanh thu giảm và tỷ lệ chuyển đổi"
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Đóng
        </button>
      }
    >
      {loading ? (
        <LoadingState compact message="Đang tải báo cáo số liệu..." />
      ) : error ? (
        <ErrorState
          compact
          title="Không thể tải báo cáo"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : (
        <div className="admin-stack-md">
          <div className="admin-grid-2">
            <StatCard
              label="Tổng tiền đã giảm"
              value={`${(summary.total_discount_amount || 0).toLocaleString('vi-VN')} đ`}
              icon={DollarSign}
              tone="accent"
            />
            <StatCard
              label="Đã sử dụng"
              value={`${summary.total_used_count || 0} lượt`}
              icon={CheckCircle}
              tone="success"
            />
            <StatCard
              label="Đang giữ chỗ"
              value={`${summary.total_reserved_count || 0} lượt`}
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Tổng mã phát hành"
              value={`${summary.total_coupons || 0}`}
              subtext={`${summary.active_coupons || 0} đang bật`}
              icon={Layers}
              tone="neutral"
            />
          </div>

          <div>
            <h4
              className="admin-row-gap-sm"
              style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '10px' }}
            >
              <Flame size={16} className="admin-text-accent" />
              <span>Top 5 mã giảm giá được dùng nhiều nhất</span>
            </h4>
            {topCoupons.length === 0 ? (
              <EmptyState compact title="Chưa có lượt sử dụng nào." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Mã Coupon</th>
                      <th>% Giảm</th>
                      <th>Đã Dùng</th>
                      <th>Hạn mức</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCoupons.map((c) => (
                      <tr key={c._id}>
                        <td>
                          <strong className="admin-code-text admin-text-primary">{c.code}</strong>
                        </td>
                        <td className="admin-cell-strong admin-text-success">
                          {c.discount_percent}%
                        </td>
                        <td>
                          <strong className="admin-text-accent">{c.used_count}</strong> lượt
                        </td>
                        <td>{c.usage_limit ? `${c.usage_limit} lượt` : 'Không giới hạn'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {batchStats.length > 0 && (
            <div>
              <h4
                className="admin-row-gap-sm"
                style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '10px' }}
              >
                <Package size={16} className="admin-text-primary" />
                <span>Thống kê theo lô phát hành (Batch Coupons)</span>
              </h4>
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Mã Lô</th>
                      <th>Số lượng phát hành</th>
                      <th>Số lượt đã dùng</th>
                      <th>Mức giảm</th>
                      <th>Ngày tạo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchStats.map((b) => (
                      <tr key={b._id}>
                        <td>
                          <span className="admin-code-pill admin-code-pill--neutral">{b._id}</span>
                        </td>
                        <td>
                          <strong>{b.issued_count}</strong> mã
                        </td>
                        <td>
                          <strong className="admin-text-accent">{b.used_count}</strong> lượt
                        </td>
                        <td>{b.discount_percent}%</td>
                        <td>
                          {b.created_at ? new Date(b.created_at).toLocaleDateString('vi-VN') : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminModal>
  );
}

export default CouponReportModal;
