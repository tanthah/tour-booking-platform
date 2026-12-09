import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Eye,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import adminPaymentsApi from '../api/payments.api';
import SyncStatusButton from '../components/SyncStatusButton';
import {
  PAYMENT_TX_STATUS_MAP,
  PAYMENT_TYPE_LABEL_MAP,
} from '../constants/paymentsConstants';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

const EMPTY_SUMMARY = {
  total_amount_success: 0,
  count_success: 0,
  count_pending: 0,
  count_failed_or_expired: 0,
  count_refunded: 0,
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

const formatDateTime = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '-');

/**
 * Trang Quản lý giao dịch thanh toán ZaloPay cho Admin (HIGH-03, II.5 #1, Q4d)
 */
export default function TransactionListPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: 15 };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;
        if (typeFilter) params.payment_type = typeFilter;

        const res = await adminPaymentsApi.listPayments(params);
        if (!active) return;
        const data = res?.data || {};
        setItems(data.items || []);
        setSummary(data.summary || EMPTY_SUMMARY);
        setPagination(normalizePagination(data.pagination, { page, limit: 15 }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách giao dịch thanh toán').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, statusFilter, typeFilter, reloadKey]);

  const columns = [
    {
      key: 'app_trans_id',
      title: 'Mã giao dịch',
      render: (tx) => (
        <div>
          <div className="admin-cell-strong admin-code-text">{tx.app_trans_id}</div>
          {tx.zp_trans_id && <div className="admin-cell-sub">ZP: {tx.zp_trans_id}</div>}
        </div>
      ),
    },
    {
      key: 'order',
      title: 'Đơn hàng / Khách hàng',
      render: (tx) => {
        const order = tx.order_id;
        const customerName =
          tx.customer_id?.full_name || order?.customer_info?.full_name || '-';
        const customerPhone = tx.customer_id?.phone || order?.customer_info?.phone || '';
        return (
          <div>
            {order?._id ? (
              <button
                type="button"
                className="admin-link-btn"
                onClick={() => navigate(`/admin/orders/${order._id}`)}
              >
                <span>{order.order_code || order._id}</span>
                <ExternalLink size={12} />
              </button>
            ) : (
              <span className="admin-text-muted">-</span>
            )}
            <div className="admin-cell-sub">
              {customerName}
              {customerPhone ? ` · ${customerPhone}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'payment_type',
      title: 'Loại giao dịch',
      render: (tx) => PAYMENT_TYPE_LABEL_MAP[tx.payment_type] || tx.payment_type,
    },
    {
      key: 'amount',
      title: 'Số tiền',
      align: 'right',
      render: (tx) => <span className="admin-cell-strong">{formatCurrency(tx.amount)}</span>,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (tx) => <StatusBadge status={tx.status} statusMap={PAYMENT_TX_STATUS_MAP} />,
    },
    {
      key: 'createdAt',
      title: 'Thời gian tạo / Thanh toán',
      render: (tx) => (
        <div className="admin-cell-sub">
          <div>Tạo: {formatDateTime(tx.createdAt)}</div>
          {tx.paid_at && (
            <div className="admin-text-success">TT: {formatDateTime(tx.paid_at)}</div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      align: 'right',
      render: (tx) => (
        <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end' }}>
          {tx.status === 'pending' && (
            <SyncStatusButton
              paymentId={tx._id}
              onSynced={() => setReloadKey((k) => k + 1)}
              size="sm"
              label="Đồng bộ"
            />
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/payments/${tx._id}`)}
            title="Xem chi tiết giao dịch"
          >
            <Eye size={14} /> Chi tiết
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <CreditCard size={24} className="admin-text-primary" /> Quản lý Thanh toán
          </span>
        }
        subtitle="Theo dõi toàn bộ giao dịch cổng ZaloPay, đối soát trạng thái và xử lý các giao dịch đang chờ"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && items.length === 0}
        items={[
          {
            key: 'success',
            label: 'Tổng tiền đã thu (thành công)',
            value: formatCurrency(summary.total_amount_success),
            subtext: `${summary.count_success} giao dịch`,
            icon: CheckCircle2,
            tone: 'success',
            active: statusFilter === 'success',
            onClick: () => {
              setStatusFilter(statusFilter === 'success' ? '' : 'success');
              setPage(1);
            },
          },
          {
            key: 'pending',
            label: 'Đang chờ thanh toán',
            value: summary.count_pending,
            subtext: 'Có thể bấm Đồng bộ ZaloPay',
            icon: Clock,
            tone: 'warning',
            active: statusFilter === 'pending',
            onClick: () => {
              setStatusFilter(statusFilter === 'pending' ? '' : 'pending');
              setPage(1);
            },
          },
          {
            key: 'failed',
            label: 'Thất bại / Hết hạn',
            value: summary.count_failed_or_expired,
            subtext: 'QR quá hạn 15 phút hoặc lỗi',
            icon: XCircle,
            tone: 'danger',
            active: statusFilter === 'failed' || statusFilter === 'expired',
            onClick: () => {
              setStatusFilter(statusFilter === 'failed' ? '' : 'failed');
              setPage(1);
            },
          },
          {
            key: 'refunded',
            label: 'Đã hoàn tiền',
            value: summary.count_refunded,
            subtext: 'Hoàn tiền qua cổng ZaloPay',
            icon: RotateCcw,
            tone: 'info',
            active: statusFilter === 'refunded',
            onClick: () => {
              setStatusFilter(statusFilter === 'refunded' ? '' : 'refunded');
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
        searchPlaceholder="Tìm theo mã giao dịch, mã ZP, mã đơn, tên hoặc SĐT khách..."
        onSearchSubmit={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'Tất cả trạng thái' },
              { value: 'pending', label: 'Đang chờ' },
              { value: 'success', label: 'Thành công' },
              { value: 'failed', label: 'Thất bại' },
              { value: 'expired', label: 'Hết hạn' },
              { value: 'cancelled', label: 'Đã hủy' },
              { value: 'refunded', label: 'Đã hoàn tiền' },
            ],
          },
          {
            key: 'payment_type',
            label: 'Loại giao dịch',
            value: typeFilter,
            onChange: (val) => {
              setTypeFilter(val);
              setPage(1);
            },
            options: [
              { value: '', label: 'Tất cả loại' },
              { value: 'deposit', label: 'Đặt cọc 30%' },
              { value: 'remaining', label: 'Thanh toán phần còn lại' },
              { value: 'full', label: 'Thanh toán toàn bộ' },
            ],
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setStatusFilter('');
          setTypeFilter('');
          setPage(1);
        }}
      />

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Chưa có giao dịch thanh toán nào khớp bộ lọc."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
      />
    </div>
  );
}
