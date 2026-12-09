import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Calendar, Eye, RefreshCw, Map, CheckCircle, FileText, XCircle } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import { parseAdminError, getErrorMessage, isCanceledError } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { usePermission } from '../../../shared/hooks/usePermission';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  ActionButtons,
  ConfirmDialog,
  Can,
} from '../../../shared/components';

const STATUS_MAP = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INACTIVE: { label: 'Ngừng HĐ', tone: 'danger' },
  DRAFT: { label: 'Bản nháp', tone: 'warning' },
};

const formatCurrency = (val) => {
  if (!val && val !== 0) return '0 đ';
  return `${Number(val).toLocaleString('vi-VN')} đ`;
};

/**
 * TourManagement — Quản lý danh sách Tour du lịch (Admin).
 */
function Tours() {
  const navigate = useNavigate();
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [tours, setTours] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, draft: 0, inactive: 0, hot: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bộ lọc
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Confirm delete
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await axiosAdmin.get('/categories/active');
        setCategories(res?.data || []);
      } catch {
        // Bỏ qua lỗi tải bộ lọc phụ chạy nền
      }
    };
    fetchCats();
  }, []);

  const fetchTours = useCallback(
    async (signal) => {
      try {
        setLoading(true);
        setError(null);
        const params = {
          page,
          limit: pageSize,
        };
        if (statusFilter && statusFilter !== 'ALL') params.status = statusFilter;
        if (categoryFilter && categoryFilter !== 'ALL') params.category_id = categoryFilter;
        if (search.trim()) params.search = search.trim();

        const res = await axiosAdmin.get('/tours', { params, signal });
        const list = res.data?.tours || [];
        setTours(list);
        if (res.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: res.data?.pagination?.total ?? list.length,
            active: list.filter((t) => t.status === 'ACTIVE').length,
            draft: list.filter((t) => t.status === 'DRAFT').length,
            inactive: list.filter((t) => t.status === 'INACTIVE').length,
            hot: list.filter((t) => t.is_hot).length,
          });
        }
        setPagination({
          total: res.data?.pagination?.total || 0,
          totalPages: res.data?.pagination?.totalPages || 1,
        });
      } catch (err) {
        if (isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách tour'));
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, pageSize, statusFilter, categoryFilter, search]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchTours(controller.signal);
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchTours]);

  const handleClearFilters = () => {
    setSearch('');
    setCategoryFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await axiosAdmin.delete(`/tours/${deleteTarget._id}`);
      showSuccess(`Đã xóa tour "${deleteTarget.title}".`);
      setDeleteTarget(null);
      fetchTours();
    } catch (err) {
      showError(getErrorMessage(err, 'Lỗi khi xóa Tour'));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'main_image',
      title: 'Ảnh',
      width: '80px',
      align: 'center',
      render: (tour) =>
        tour.main_image ? (
          <img src={tour.main_image} alt={tour.title} className="admin-thumb-sm" />
        ) : (
          <div className="admin-thumb-placeholder" aria-hidden="true" />
        ),
    },
    {
      key: 'code',
      title: 'Mã Tour',
      width: '120px',
      render: (tour) => <span className="admin-cell-strong">{tour.code}</span>,
    },
    {
      key: 'title',
      title: 'Tên Tour',
      render: (tour) => (
        <div className="admin-row-gap-sm">
          <span className="admin-truncate-cell" title={tour.title}>
            {tour.title}
          </span>
          {tour.is_hot && <StatusBadge label="HOT" tone="danger" />}
        </div>
      ),
    },
    {
      key: 'duration',
      title: 'Thời lượng',
      width: '120px',
      render: (tour) => tour.duration || '-',
    },
    {
      key: 'sale_price',
      title: 'Giá bán (sale_price)',
      width: '160px',
      render: (tour) => (
        <div>
          <div className="admin-price-danger">
            {formatCurrency(tour.sale_price || tour.original_price)}
          </div>
          {tour.discount_percent > 0 && (
            <div className="admin-price-old">
              {formatCurrency(tour.original_price)} (-{tour.discount_percent}%)
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      title: 'Danh mục',
      width: '180px',
      render: (tour) => {
        const catName =
          tour.category_id?.name ||
          (tour.category === 'DOMESTIC'
            ? 'Tour trong nước'
            : tour.category === 'INTERNATIONAL'
              ? 'Tour nước ngoài'
              : '-');
        const parentName = tour.category_id?.parent_id?.name;
        return (
          <div>
            <div className="admin-cell-strong">{catName}</div>
            {parentName && <div className="admin-cell-sub">{parentName}</div>}
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '130px',
      render: (tour) => <StatusBadge status={tour.status} statusMap={STATUS_MAP} />,
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '150px',
      align: 'center',
      render: (tour) => (
        <ActionButtons
          actions={[
            {
              key: 'view',
              icon: Eye,
              title: 'Xem tour trên website',
              to: `/tour/${tour._id}`,
              variant: 'view',
            },
            hasPerm(['schedule.view', 'schedule.create', 'schedule.update']) && {
              key: 'departures',
              icon: Calendar,
              title: 'Quản lý lịch khởi hành',
              onClick: () => navigate(`/admin/tours/edit/${tour._id}?tab=departures`),
              variant: 'calendar',
            },
            hasPerm('tour.update') && {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa thông tin Tour',
              onClick: () => navigate(`/admin/tours/edit/${tour._id}`),
              variant: 'edit',
            },
            hasPerm('tour.delete') && {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa Tour',
              onClick: () => setDeleteTarget(tour),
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
        title="Quản lý Tour Du Lịch"
        subtitle="Quản lý thông tin chi tiết tour, giá khuyến mãi, lịch trình và các đợt khởi hành"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fetchTours()}
              disabled={loading}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            <Can perform="tour.create">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate('/admin/tours/create')}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Thêm Tour mới</span>
              </button>
            </Can>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && tours.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng số Tour',
            value: summary.total,
            subtext: summary.hot > 0 ? `${summary.hot} tour nổi bật (HOT)` : 'Toàn hệ thống',
            icon: Map,
            tone: 'primary',
            active: statusFilter === '',
            onClick: () => {
              setStatusFilter('');
              setPage(1);
            },
          },
          {
            key: 'active',
            label: 'Đang hoạt động',
            value: summary.active,
            icon: CheckCircle,
            tone: 'success',
            active: statusFilter === 'ACTIVE',
            onClick: () => {
              setStatusFilter(statusFilter === 'ACTIVE' ? '' : 'ACTIVE');
              setPage(1);
            },
          },
          {
            key: 'draft',
            label: 'Bản nháp',
            value: summary.draft,
            icon: FileText,
            tone: 'warning',
            active: statusFilter === 'DRAFT',
            onClick: () => {
              setStatusFilter(statusFilter === 'DRAFT' ? '' : 'DRAFT');
              setPage(1);
            },
          },
          {
            key: 'inactive',
            label: 'Ngừng hoạt động',
            value: summary.inactive,
            icon: XCircle,
            tone: 'danger',
            active: statusFilter === 'INACTIVE',
            onClick: () => {
              setStatusFilter(statusFilter === 'INACTIVE' ? '' : 'INACTIVE');
              setPage(1);
            },
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm theo tên hoặc mã Tour..."
        filters={[
          {
            key: 'category',
            label: 'Danh mục',
            value: categoryFilter,
            onChange: (val) => {
              setCategoryFilter(val);
              setPage(1);
            },
            placeholder: 'Tất cả danh mục',
            options: categories.map((c) => ({
              value: c._id,
              label: c.parent_id?.name ? `${c.name} (${c.parent_id.name})` : c.name,
            })),
            width: '200px',
          },
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            placeholder: 'Tất cả trạng thái',
            options: [
              { value: 'ACTIVE', label: 'Hoạt động (ACTIVE)' },
              { value: 'DRAFT', label: 'Bản nháp (DRAFT)' },
              { value: 'INACTIVE', label: 'Ngừng HĐ (INACTIVE)' },
            ],
            width: '160px',
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <AdminDataTable
        columns={columns}
        data={tours}
        loading={loading}
        error={error}
        onRetry={() => fetchTours()}
        emptyText="Không tìm thấy tour phù hợp."
        currentPage={page}
        pageSize={pageSize}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setPage(1);
        }}
      />

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa Tour"
        description={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa tour "${deleteTarget.title}" (${deleteTarget.code})?`
            : ''
        }
        confirmText="Xóa Tour"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default Tours;
