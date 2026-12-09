import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, ExternalLink, RefreshCw, ShoppingBag, Clock, CheckCircle2, Award } from 'lucide-react';
import adminOrdersApi from '../api/orders.api';
import OrderDetailModal from '../components/OrderDetailModal';
import { ORDER_STATUS_MAP, PAYMENT_STATUS_MAP } from '../constants/ordersConstants';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  ActionButtons,
  ConfirmDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

const STATUS_OPTIONS = [
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'DEPOSIT_CONFIRMED', label: 'Đã cọc 30%' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'AWAITING_STAFF', label: 'Chờ xử lý (quá hạn)' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const PAYMENT_OPTIONS = [
  { value: 'PENDING', label: 'Chưa thanh toán' },
  { value: 'DEPOSIT_PAID', label: 'Đã nhận cọc' },
  { value: 'PAID', label: 'Đã thanh toán đủ' },
  { value: 'FAILED', label: 'Thất bại' },
  { value: 'REFUNDED', label: 'Đã hoàn tiền' },
];

/**
 * OrderManagementPage - Trang quản lý Đơn hàng cho Admin/Staff
 */
function OrderManagementPage() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    pending_payment: 0,
    deposit_confirmed: 0,
    confirmed: 0,
    awaiting_staff: 0,
    completed: 0,
    cancelled: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        const params = { page, limit };
        if (filterStatus) params.order_status = filterStatus;
        if (filterPayment) params.payment_status = filterPayment;
        if (searchTerm.trim()) params.search = searchTerm.trim();

        const res = await adminOrdersApi.listOrders(params);
        if (!active) return;
        const list = res.data?.orders || [];
        setOrders(list);
        if (res.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: res.data?.pagination?.total ?? list.length,
            pending_payment: list.filter((o) => o.order_status === 'PENDING_PAYMENT').length,
            deposit_confirmed: list.filter((o) => o.order_status === 'DEPOSIT_CONFIRMED').length,
            confirmed: list.filter((o) => o.order_status === 'CONFIRMED').length,
            awaiting_staff: list.filter((o) => o.order_status === 'AWAITING_STAFF').length,
            completed: list.filter((o) => o.order_status === 'COMPLETED').length,
            cancelled: list.filter((o) => o.order_status === 'CANCELLED').length,
          });
        }
        setPagination(normalizePagination(res.data?.pagination, { page, limit }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách đơn hàng').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, limit, filterStatus, filterPayment, searchTerm, reloadKey]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setFilterStatus('');
    setFilterPayment('');
    setPage(1);
  };

  const handleViewDetailModal = async (orderId) => {
    try {
      const res = await adminOrdersApi.getOrderDetail(orderId);
      setSelectedOrder(res.data);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể tải chi tiết đơn hàng').message);
    }
  };

  const handleRequestUpdateStatus = (orderId, statusData) => {
    const label =
      statusData.payment_status === 'PAID'
        ? 'xác nhận đơn hàng đã thanh toán đủ 100%'
        : statusData.order_status === 'COMPLETED'
          ? 'đánh dấu đơn hàng đã hoàn thành'
          : 'cập nhật trạng thái đơn hàng này';
    setPendingStatusUpdate({
      orderId,
      statusData,
      message: `Bạn có chắc chắn muốn ${label}?`,
    });
  };

  const handleConfirmUpdateStatus = async () => {
    if (!pendingStatusUpdate) return;
    try {
      setUpdating(true);
      await adminOrdersApi.updateOrderStatus(
        pendingStatusUpdate.orderId,
        pendingStatusUpdate.statusData,
      );
      showSuccess('Cập nhật trạng thái đơn hàng thành công!');
      setPendingStatusUpdate(null);
      setSelectedOrder(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể cập nhật trạng thái').message);
    } finally {
      setUpdating(false);
    }
  };

  const columns = [
    {
      key: 'order_code',
      title: 'Mã đơn',
      width: '140px',
      render: (order) => (
        <button
          type="button"
          className="admin-link-btn"
          onClick={() => navigate(`/admin/orders/${order._id}`)}
        >
          {order.order_code}
        </button>
      ),
    },
    {
      key: 'customer_name',
      title: 'Khách hàng',
      render: (order) => order.customer_info?.full_name || 'N/A',
    },
    {
      key: 'customer_phone',
      title: 'Số điện thoại',
      width: '130px',
      render: (order) => order.customer_info?.phone || 'N/A',
    },
    {
      key: 'total_amount',
      title: 'Tổng tiền',
      width: '150px',
      render: (order) => (
        <span className="admin-price-danger">
          {(order.total_amount || 0).toLocaleString('vi-VN')} đ
        </span>
      ),
    },
    {
      key: 'order_status',
      title: 'Đơn hàng',
      width: '150px',
      render: (order) => <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />,
    },
    {
      key: 'payment_status',
      title: 'Thanh toán',
      width: '140px',
      render: (order) => (
        <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày tạo',
      width: '120px',
      render: (order) => (
        <span className="admin-cell-sub">
          {new Date(order.created_at).toLocaleDateString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '120px',
      align: 'center',
      render: (order) => (
        <ActionButtons
          actions={[
            {
              key: 'view',
              icon: Eye,
              title: 'Xem nhanh đơn hàng',
              onClick: () => handleViewDetailModal(order._id),
              variant: 'view',
            },
            {
              key: 'detail',
              icon: ExternalLink,
              title: 'Mở trang chi tiết đơn hàng',
              onClick: () => navigate(`/admin/orders/${order._id}`),
              variant: 'edit',
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Đơn hàng"
        subtitle="Theo dõi, tra cứu trạng thái thanh toán và xử lý đơn đặt tour của khách hàng"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Làm mới danh sách"
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && orders.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng đơn hàng',
            value: summary.total,
            subtext: summary.cancelled > 0 ? `${summary.cancelled} đơn đã hủy` : 'Toàn hệ thống',
            icon: ShoppingBag,
            tone: 'primary',
            active: filterStatus === '',
            onClick: () => {
              setFilterStatus('');
              setPage(1);
            },
          },
          {
            key: 'pending',
            label: 'Chờ thanh toán / Quá hạn',
            value: summary.pending_payment + summary.awaiting_staff,
            subtext:
              summary.awaiting_staff > 0
                ? `${summary.awaiting_staff} đơn quá hạn cần xử lý`
                : 'Đang chờ thanh toán',
            icon: Clock,
            tone: 'warning',
            active: filterStatus === 'PENDING_PAYMENT' || filterStatus === 'AWAITING_STAFF',
            onClick: () => {
              const target = summary.awaiting_staff > 0 ? 'AWAITING_STAFF' : 'PENDING_PAYMENT';
              setFilterStatus(filterStatus === target ? '' : target);
              setPage(1);
            },
          },
          {
            key: 'confirmed',
            label: 'Đã cọc & Đã xác nhận',
            value: summary.deposit_confirmed + summary.confirmed,
            subtext: `${summary.deposit_confirmed} đã cọc · ${summary.confirmed} xác nhận`,
            icon: CheckCircle2,
            tone: 'info',
            active: filterStatus === 'CONFIRMED' || filterStatus === 'DEPOSIT_CONFIRMED',
            onClick: () => {
              setFilterStatus(filterStatus === 'CONFIRMED' ? '' : 'CONFIRMED');
              setPage(1);
            },
          },
          {
            key: 'completed',
            label: 'Hoàn thành',
            value: summary.completed,
            icon: Award,
            tone: 'success',
            active: filterStatus === 'COMPLETED',
            onClick: () => {
              setFilterStatus(filterStatus === 'COMPLETED' ? '' : 'COMPLETED');
              setPage(1);
            },
          },
        ]}
      />

      <AdminFilterBar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm mã đơn, tên khách, SĐT..."
        onSearchSubmit={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
        filters={[
          {
            key: 'order_status',
            value: filterStatus,
            onChange: (val) => {
              setFilterStatus(val);
              setPage(1);
            },
            placeholder: 'Tất cả trạng thái',
            options: STATUS_OPTIONS,
            width: '180px',
          },
          {
            key: 'payment_status',
            value: filterPayment,
            onChange: (val) => {
              setFilterPayment(val);
              setPage(1);
            },
            placeholder: 'Tất cả thanh toán',
            options: PAYMENT_OPTIONS,
            width: '180px',
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <AdminDataTable
        columns={columns}
        data={orders}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Không tìm thấy đơn hàng nào."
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

      {selectedOrder && (
        <OrderDetailModal
          show
          order={selectedOrder}
          updating={updating}
          onClose={() => {
            setSelectedOrder(null);
            setReloadKey((k) => k + 1);
          }}
          onUpdateStatus={handleRequestUpdateStatus}
        />
      )}

      <ConfirmDialog
        show={Boolean(pendingStatusUpdate)}
        title="Cập nhật trạng thái đơn hàng"
        message={pendingStatusUpdate?.message || ''}
        confirmText="Xác nhận"
        variant="primary"
        loading={updating}
        onConfirm={handleConfirmUpdateStatus}
        onCancel={() => !updating && setPendingStatusUpdate(null)}
      />
    </div>
  );
}

export default OrderManagementPage;
