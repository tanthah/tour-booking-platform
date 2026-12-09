import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  History,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  Ticket,
  BarChart3,
  FileText,
  CheckCircle2,
  Clock,
  TrendingUp,
} from 'lucide-react';
import promotionsApi from '../api/promotions.api';
import Can from '../../../shared/components/Can';
import { usePermission } from '../../../shared/hooks/usePermission';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';
import CouponUsagesModal from '../components/CouponUsagesModal';
import CouponReportModal from '../components/CouponReportModal';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  ActionButtons,
  StatusBadge,
  ConfirmDialog,
} from '../../../shared/components';

function Coupons() {
  const navigate = useNavigate();
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [coupons, setCoupons] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active_valid: 0,
    inactive: 0,
    expired: 0,
    total_used: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCouponForUsage, setSelectedCouponForUsage] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAllUsagesModal, setShowAllUsagesModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCoupons() {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit };
        if (filterStatus) params.status = filterStatus;
        if (search.trim()) params.search = search.trim();

        const res = await promotionsApi.getCoupons(params);
        if (!active) return;
        const data = res?.data || res;
        const list = data.coupons || [];
        setCoupons(list);
        if (data.summary) {
          setSummary(data.summary);
        } else {
          const now = new Date();
          setSummary({
            total: data.pagination?.total ?? list.length,
            active_valid: list.filter((c) => c.status === 'ACTIVE' && new Date(c.end_at) >= now)
              .length,
            inactive: list.filter((c) => c.status === 'INACTIVE').length,
            expired: list.filter((c) => new Date(c.end_at) < now).length,
            total_used: list.reduce((sum, c) => sum + (Number(c.used_count) || 0), 0),
          });
        }
        setPagination(normalizePagination(data.pagination, { page, limit }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách coupon').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCoupons();
    return () => {
      active = false;
    };
  }, [page, limit, filterStatus, search, reloadKey]);

  const handleClearFilters = () => {
    setSearch('');
    setFilterStatus('');
    setPage(1);
  };

  const handleToggleStatus = async (coupon) => {
    if (!hasPerm('coupon.manage')) return;
    const nextStatus = coupon.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await promotionsApi.changeCouponStatus(coupon._id, nextStatus);
      showSuccess(
        nextStatus === 'ACTIVE'
          ? `Đã kích hoạt mã ${coupon.code}`
          : `Đã tạm dừng mã ${coupon.code}`,
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi cập nhật trạng thái').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await promotionsApi.deleteCoupon(deleteTarget._id);
      showSuccess(`Đã xóa mã giảm giá ${deleteTarget.code}`);
      setDeleteTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi xóa coupon').message);
    } finally {
      setDeleting(false);
    }
  };

  const isExpired = (endAt) => new Date() > new Date(endAt);

  const columns = [
    {
      key: 'code',
      title: 'Mã Coupon',
      render: (c) => (
        <div>
          <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', gap: '6px' }}>
            <span className="admin-code-pill">{c.code}</span>
            {c.user_target === 'NEW_USER' && (
              <StatusBadge tone="success" label="Khách mới" />
            )}
            {c.applies_to === 'CATEGORY' && (
              <StatusBadge
                tone="info"
                label={c.applicable_categories?.includes('DOMESTIC') ? 'Trong nước' : 'Nước ngoài'}
              />
            )}
            {c.applies_to === 'SEASON' && (
              <StatusBadge tone="warning" label={`Mùa ${c.applicable_seasons?.join('/')}`} />
            )}
            {c.is_batch && (
              <StatusBadge tone="purple" label={`Lô ${c.batch_id?.slice(-4)}`} />
            )}
          </div>
          {c.description && (
            <div className="admin-cell-sub admin-truncate-cell" style={{ marginTop: '4px' }}>
              {c.description}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'discount',
      title: 'Mức giảm',
      width: '150px',
      render: (c) => (
        <div>
          <div className="admin-cell-strong admin-text-success">{c.discount_percent}%</div>
          <div className="admin-cell-sub">
            {c.max_discount_amount
              ? `Tối đa ${c.max_discount_amount.toLocaleString('vi-VN')} đ`
              : 'Không giới hạn max'}
          </div>
        </div>
      ),
    },
    {
      key: 'min_order_amount',
      title: 'Đơn tối thiểu',
      width: '130px',
      render: (c) =>
        c.min_order_amount ? `${c.min_order_amount.toLocaleString('vi-VN')} đ` : 'Không yêu cầu',
    },
    {
      key: 'usage',
      title: 'Lượt dùng',
      width: '120px',
      render: (c) => (
        <span>
          <strong>{c.used_count}</strong>
          <span className="admin-text-muted"> / {c.usage_limit ?? '∞'}</span>
        </span>
      ),
    },
    {
      key: 'per_user_limit',
      title: 'Mỗi khách',
      width: '100px',
      render: (c) => `${c.per_user_limit} lần`,
    },
    {
      key: 'validity',
      title: 'Thời hạn',
      width: '140px',
      render: (c) => {
        const expired = isExpired(c.end_at);
        return (
          <div className="admin-cell-sub">
            <div>{new Date(c.start_at).toLocaleDateString('vi-VN')}</div>
            <div>→ {new Date(c.end_at).toLocaleDateString('vi-VN')}</div>
            {expired && <StatusBadge tone="danger" label="HẾT HẠN" />}
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '130px',
      render: (c) => {
        const canManage = hasPerm('coupon.manage');
        const isActive = c.status === 'ACTIVE';
        return (
          <button
            type="button"
            disabled={!canManage}
            onClick={() => handleToggleStatus(c)}
            className={`admin-status-toggle ${
              isActive ? 'admin-status-toggle--active' : 'admin-status-toggle--inactive'
            }`}
            title={
              canManage
                ? 'Bấm để bật/tắt kích hoạt'
                : 'Bạn không có quyền thay đổi trạng thái'
            }
          >
            {isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
            <span>{c.status}</span>
          </button>
        );
      },
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '130px',
      align: 'center',
      render: (c) => (
        <ActionButtons
          actions={[
            {
              key: 'history',
              icon: History,
              title: 'Xem lịch sử sử dụng',
              onClick: () => setSelectedCouponForUsage(c),
              variant: 'view',
            },
            hasPerm('coupon.manage') && {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa mã giảm giá',
              onClick: () => navigate(`/admin/coupons/edit/${c._id}`),
              variant: 'edit',
            },
            hasPerm('coupon.manage') && {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa mã giảm giá',
              onClick: () => setDeleteTarget(c),
              variant: 'delete',
            },
          ].filter(Boolean)}
        />
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <Ticket size={24} className="admin-text-primary" /> Quản lý Mã giảm giá (Coupon)
          </span>
        }
        subtitle="Quản lý các chương trình ưu đãi, kiểm tra lượt sử dụng và cấu hình điều kiện áp dụng"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowReportModal(true)}
              title="Xem báo cáo chiến dịch"
            >
              <BarChart3 size={17} />
              <span>Báo Cáo</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAllUsagesModal(true)}
              title="Xem toàn bộ lịch sử sử dụng"
            >
              <FileText size={17} />
              <span>Lịch Sử Dùng</span>
            </button>
            <Can perform="coupon.manage">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/admin/coupons/create')}
              >
                <Plus size={18} />
                <span>Thêm Coupon mới</span>
              </button>
            </Can>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && coupons.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng mã Coupon',
            value: summary.total,
            icon: Ticket,
            tone: 'primary',
            active: filterStatus === '',
            onClick: () => {
              setFilterStatus('');
              setPage(1);
            },
          },
          {
            key: 'active',
            label: 'Đang hoạt động còn hạn',
            value: summary.active_valid,
            icon: CheckCircle2,
            tone: 'success',
            active: filterStatus === 'ACTIVE',
            onClick: () => {
              setFilterStatus(filterStatus === 'ACTIVE' ? '' : 'ACTIVE');
              setPage(1);
            },
          },
          {
            key: 'inactive_expired',
            label: 'Tạm tắt / Hết hạn',
            value: summary.inactive,
            subtext: `${summary.expired} mã đã quá hạn`,
            icon: Clock,
            tone: 'warning',
            active: filterStatus === 'INACTIVE',
            onClick: () => {
              setFilterStatus(filterStatus === 'INACTIVE' ? '' : 'INACTIVE');
              setPage(1);
            },
          },
          {
            key: 'used',
            label: 'Tổng lượt đã sử dụng',
            value: summary.total_used,
            icon: TrendingUp,
            tone: 'info',
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo mã hoặc mô tả..."
        onSearchSubmit={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
        filters={[
          {
            key: 'status',
            value: filterStatus,
            onChange: (val) => {
              setFilterStatus(val);
              setPage(1);
            },
            placeholder: 'Tất cả trạng thái',
            options: [
              { value: 'ACTIVE', label: 'Đang kích hoạt (ACTIVE)' },
              { value: 'INACTIVE', label: 'Tạm tắt (INACTIVE)' },
            ],
            width: '200px',
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <AdminDataTable
        columns={columns}
        data={coupons}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Chưa có mã giảm giá nào phù hợp."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(newLimit) => {
          setLimit(newLimit);
          setPage(1);
        }}
      />

      {selectedCouponForUsage && (
        <CouponUsagesModal
          show
          coupon={selectedCouponForUsage}
          onClose={() => setSelectedCouponForUsage(null)}
        />
      )}

      {showAllUsagesModal && (
        <CouponUsagesModal
          show
          coupon={null}
          onClose={() => setShowAllUsagesModal(false)}
        />
      )}

      {showReportModal && (
        <CouponReportModal show onClose={() => setShowReportModal(false)} />
      )}

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa mã giảm giá"
        message={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa coupon "${deleteTarget.code}"? Hành động này không thể hoàn tác.`
            : ''
        }
        confirmText="Xóa coupon"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}

export default Coupons;
