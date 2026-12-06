import { useState, useEffect } from 'react';
import { Download, Filter } from 'lucide-react';
import promotionsApi from '../api/promotions.api';
import { AdminModal, StatusBadge, AdminDataTable } from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

const USAGE_STATUS_MAP = {
  RESERVED: { tone: 'warning', label: 'Đang giữ chỗ' },
  USED: { tone: 'success', label: 'Đã thanh toán' },
  RELEASED: { tone: 'danger', label: 'Đã giải phóng' },
};

function CouponUsagesModal({ show = true, coupon, onClose }) {
  const { showError } = useAdminFeedback();

  const [usages, setUsages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [reloadKey, setReloadKey] = useState(0);
  const [exporting, setExporting] = useState(false);

  const couponId = coupon?._id || null;

  useEffect(() => {
    if (!show) return;
    let active = true;
    async function loadUsages() {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit: 10 };
        if (statusFilter) params.status = statusFilter;

        const res = await promotionsApi.getCouponUsages(couponId, params);
        if (!active) return;
        const data = res?.data || res;
        setUsages(data.usages || []);
        setPagination(normalizePagination(data.pagination, { page, limit: 10 }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Lỗi khi tải lịch sử sử dụng').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadUsages();
    return () => {
      active = false;
    };
  }, [show, couponId, statusFilter, page, reloadKey]);

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const params = {};
      if (coupon) params.coupon_id = coupon._id;
      if (statusFilter) params.status = statusFilter;

      const res = await promotionsApi.exportUsagesCsv(params);
      const blob = new Blob([res.data || res], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `coupon_usages_${coupon ? coupon.code : 'all'}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể xuất file CSV').message);
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'coupon_code',
      title: 'Mã Coupon',
      hidden: Boolean(coupon),
      render: (u) => (
        <span className="admin-code-text admin-text-primary" style={{ fontWeight: 700 }}>
          {u.coupon_id?.code || 'N/A'}
        </span>
      ),
    },
    {
      key: 'customer',
      title: 'Khách hàng',
      render: (u) => (
        <div>
          <div className="admin-cell-strong">{u.user_id?.full_name || 'Khách vãng lai'}</div>
          <div className="admin-cell-sub">{u.user_id?.phone || u.user_id?.email || ''}</div>
        </div>
      ),
    },
    {
      key: 'order_code',
      title: 'Mã đơn',
      render: (u) => (
        <span className="admin-mono" style={{ fontWeight: 600 }}>
          {u.booking_id?.order_code || u.booking_id?._id?.slice(-8) || 'N/A'}
        </span>
      ),
    },
    {
      key: 'discount_amount',
      title: 'Số tiền giảm',
      render: (u) => (
        <span className="admin-price-danger">
          -{(u.discount_amount || 0).toLocaleString('vi-VN')} đ
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '140px',
      render: (u) => <StatusBadge status={u.status} statusMap={USAGE_STATUS_MAP} />,
    },
    {
      key: 'created_at',
      title: 'Thời gian',
      width: '150px',
      render: (u) => (
        <span className="admin-cell-sub">
          {new Date(u.created_at).toLocaleString('vi-VN')}
        </span>
      ),
    },
  ];

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="lg"
      title={
        coupon ? (
          <>
            Lịch sử mã: <span className="admin-text-primary">{coupon.code}</span>
          </>
        ) : (
          'Toàn bộ lịch sử sử dụng Coupon'
        )
      }
      subtitle={`Tổng cộng ${pagination.total} lượt áp dụng mã trong hệ thống`}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Đóng
        </button>
      }
    >
      <div className="admin-modal-toolbar">
        <div className="admin-row-gap-sm">
          <Filter size={15} className="admin-text-muted" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="form-control"
            style={{ width: 'auto', minWidth: '210px', padding: '6px 10px' }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="USED">Đã thanh toán (USED)</option>
            <option value="RESERVED">Đang giữ chỗ (RESERVED)</option>
            <option value="RELEASED">Đã giải phóng (RELEASED)</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleExportCsv}
          disabled={exporting}
        >
          <Download size={14} />
          <span>{exporting ? 'Đang xuất...' : 'Xuất file CSV'}</span>
        </button>
      </div>

      <AdminDataTable
        columns={columns}
        data={usages}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Chưa có lượt sử dụng nào thỏa mãn bộ lọc."
        hideStt
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
      />
    </AdminModal>
  );
}

export default CouponUsagesModal;
