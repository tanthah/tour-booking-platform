import { useState, useEffect, useCallback } from 'react';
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
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
} from '../../../shared/components';

export const PAYMENT_TX_STATUS_MAP = {
  pending: { label: 'Đang chờ', bg: '#fef3c7', color: '#92400e' },
  success: { label: 'Thành công', bg: '#dcfce7', color: '#166534' },
  failed: { label: 'Thất bại', bg: '#fee2e2', color: '#991b1b' },
  expired: { label: 'Hết hạn', bg: '#f1f5f9', color: '#475569' },
  cancelled: { label: 'Đã hủy', bg: '#f1f5f9', color: '#64748b' },
  refunded: { label: 'Đã hoàn tiền', bg: '#e0e7ff', color: '#3730a3' },
};

export const PAYMENT_TYPE_LABEL_MAP = {
  deposit: 'Đặt cọc 30%',
  remaining: 'Thanh toán phần còn lại',
  full: 'Thanh toán toàn bộ',
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;

const formatDateTime = (val) =>
  val ? new Date(val).toLocaleString('vi-VN') : '-';

/**
 * Trang Quản lý giao dịch thanh toán ZaloPay cho Admin (HIGH-03, II.5 #1, Q4d)
 */
export default function TransactionListPage() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total_amount_success: 0,
    count_success: 0,
    count_pending: 0,
    count_failed_or_expired: 0,
    count_refunded: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const fetchPayments = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: pagination.limit };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;
        if (typeFilter) params.payment_type = typeFilter;

        const res = await adminPaymentsApi.listPayments(params);
        const data = res?.data || {};
        setItems(data.items || []);
        setSummary(
          data.summary || {
            total_amount_success: 0,
            count_success: 0,
            count_pending: 0,
            count_failed_or_expired: 0,
            count_refunded: 0,
          }
        );
        setPagination(
          data.pagination || { page, limit: 15, total: 0, totalPages: 1 }
        );
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách giao dịch thanh toán');
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, typeFilter, pagination.limit]
  );

  useEffect(() => {
    const timer = setTimeout(() => fetchPayments(1), 200);
    return () => clearTimeout(timer);
  }, [fetchPayments]);

  const columns = [
    {
      key: 'app_trans_id',
      title: 'Mã giao dịch',
      render: (tx) => (
        <div>
          <div
            style={{
              fontWeight: 700,
              color: '#0f172a',
              fontFamily: 'monospace',
              fontSize: '13px',
            }}
          >
            {tx.app_trans_id}
          </div>
          {tx.zp_trans_id && (
            <div style={{ fontSize: '12px', color: '#64748b' }}>
              ZP: {tx.zp_trans_id}
            </div>
          )}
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
        const customerPhone =
          tx.customer_id?.phone || order?.customer_info?.phone || '';
        return (
          <div>
            {order?._id ? (
              <button
                type="button"
                onClick={() => navigate(`/admin/orders/${order._id}`)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  color: '#2563eb',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '13px',
                }}
              >
                {order.order_code || order._id}
                <ExternalLink size={12} />
              </button>
            ) : (
              <span style={{ color: '#94a3b8' }}>-</span>
            )}
            <div style={{ fontSize: '12px', color: '#475569' }}>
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
      render: (tx) => (
        <span style={{ fontSize: '13px', color: '#334155', fontWeight: 500 }}>
          {PAYMENT_TYPE_LABEL_MAP[tx.payment_type] || tx.payment_type}
        </span>
      ),
    },
    {
      key: 'amount',
      title: 'Số tiền',
      align: 'right',
      render: (tx) => (
        <span style={{ fontWeight: 700, color: '#0f172a' }}>
          {formatCurrency(tx.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (tx) => {
        const meta = PAYMENT_TX_STATUS_MAP[tx.status] || {
          label: tx.status,
          bg: '#f1f5f9',
          color: '#475569',
        };
        return (
          <span
            style={{
              padding: '3px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 600,
              background: meta.bg,
              color: meta.color,
              whiteSpace: 'nowrap',
            }}
          >
            {meta.label}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      title: 'Thời gian tạo / Thanh toán',
      render: (tx) => (
        <div style={{ fontSize: '12.5px', color: '#475569' }}>
          <div>Tạo: {formatDateTime(tx.createdAt)}</div>
          {tx.paid_at && (
            <div style={{ color: '#15803d' }}>
              TT: {formatDateTime(tx.paid_at)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      align: 'right',
      render: (tx) => (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            justifyContent: 'flex-end',
          }}
        >
          {tx.status === 'pending' && (
            <SyncStatusButton
              paymentId={tx._id}
              onSynced={() => fetchPayments(pagination.page)}
              size="sm"
              label="Đồng bộ"
            />
          )}
          <button
            type="button"
            onClick={() => navigate(`/admin/payments/${tx._id}`)}
            title="Xem chi tiết giao dịch"
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#334155',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Eye size={14} /> Chi tiết
          </button>
        </div>
      ),
    },
  ];

  const kpiCards = [
    {
      label: 'Tổng tiền đã thu (thành công)',
      value: formatCurrency(summary.total_amount_success),
      sub: `${summary.count_success} giao dịch`,
      icon: CheckCircle2,
      color: '#15803d',
      bg: '#dcfce7',
    },
    {
      label: 'Đang chờ thanh toán',
      value: summary.count_pending,
      sub: 'Có thể bấm Đồng bộ ZaloPay',
      icon: Clock,
      color: '#b45309',
      bg: '#fef3c7',
    },
    {
      label: 'Thất bại / Hết hạn',
      value: summary.count_failed_or_expired,
      sub: 'QR quá hạn 15 phút hoặc lỗi',
      icon: XCircle,
      color: '#b91c1c',
      bg: '#fee2e2',
    },
    {
      label: 'Đã hoàn tiền',
      value: summary.count_refunded,
      sub: 'Hoàn tiền qua cổng ZaloPay',
      icon: RotateCcw,
      color: '#3730a3',
      bg: '#e0e7ff',
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={24} color="var(--primary-color)" /> Quản lý Thanh toán
          </span>
        }
        subtitle="Theo dõi toàn bộ giao dịch cổng ZaloPay, đối soát trạng thái và xử lý các giao dịch đang chờ"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchPayments(pagination.page)}
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
          </button>
        }
      />

      {/* KPI Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
          marginBottom: '18px',
        }}
      >
        {kpiCards.map((card) => {
          const IconComp = card.icon;
          return (
            <div
              key={card.label}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: card.bg,
                  color: card.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconComp size={20} />
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
                  {card.label}
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                  {card.value}
                </div>
                <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>{card.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo mã giao dịch, mã ZP, mã đơn, tên hoặc SĐT khách..."
        onSearchSubmit={() => fetchPayments(1)}
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            value: statusFilter,
            onChange: setStatusFilter,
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
            onChange: setTypeFilter,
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
        }}
      />

      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            background: '#fef2f2',
            color: '#dc2626',
            marginBottom: '12px',
            fontSize: '13.5px',
          }}
        >
          {error}
        </div>
      )}

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        emptyText="Chưa có giao dịch thanh toán nào khớp bộ lọc."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => fetchPayments(p)}
      />
    </div>
  );
}
