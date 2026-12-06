import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  Eye,
  RefreshCw,
  Clock,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import adminCancellationsApi from '../api/cancellations.api';
import { REFUND_STATUS_BADGE } from '../components/RefundProcessPanel';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
} from '../../../shared/components';

export const CANCEL_REQUEST_STATUS_MAP = {
  PENDING_REVIEW: { label: 'Chờ kiểm tra (B1)', bg: '#fef3c7', color: '#92400e' },
  REVIEWED: { label: 'Chờ duyệt (B2)', bg: '#e0f2fe', color: '#0369a1' },
  APPROVED: { label: 'Đã duyệt hủy', bg: '#dcfce7', color: '#166534' },
  REJECTED: { label: 'Đã từ chối', bg: '#fee2e2', color: '#991b1b' },
};

const formatCurrency = (val) => `${Number(val || 0).toLocaleString('vi-VN')} đ`;
const formatDateTime = (val) => (val ? new Date(val).toLocaleString('vi-VN') : '-');

/**
 * Trang Quản lý Hủy tour (2 bước) & Hoàn tiền cho Admin / Staff (HIGH-03, II.5 #3–7)
 */
export default function CancelRequestListPage() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('CANCELLATIONS'); // 'CANCELLATIONS' | 'REFUNDS'

  // Tab 1: Cancellation Requests
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    pending_review: 0,
    reviewed: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Tab 2: Refunds
  const [refunds, setRefunds] = useState([]);
  const [refundPagination, setRefundPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [refundStatusFilter, setRefundStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCancellations = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: pagination.limit };
        if (search.trim()) params.search = search.trim();
        if (statusFilter) params.status = statusFilter;

        const res = await adminCancellationsApi.listCancellations(params);
        const data = res?.data || {};
        setItems(data.items || []);
        setSummary(
          data.summary || {
            pending_review: 0,
            reviewed: 0,
            approved: 0,
            rejected: 0,
            total: 0,
          }
        );
        setPagination(
          data.pagination || { page, limit: 15, total: 0, totalPages: 1 }
        );
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách yêu cầu hủy tour');
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, pagination.limit]
  );

  const fetchRefunds = useCallback(
    async (page = 1) => {
      try {
        setLoading(true);
        setError('');
        const params = { page, limit: refundPagination.limit };
        if (refundStatusFilter) params.status = refundStatusFilter;

        const res = await adminCancellationsApi.listRefunds(params);
        const data = res?.data || {};
        setRefunds(data.refunds || []);
        setRefundPagination(
          data.pagination || { page, limit: 15, total: 0, totalPages: 1 }
        );
      } catch (err) {
        setError(err?.message || 'Không thể tải danh sách hoàn tiền');
      } finally {
        setLoading(false);
      }
    },
    [refundStatusFilter, refundPagination.limit]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'CANCELLATIONS') {
        fetchCancellations(1);
      } else {
        fetchRefunds(1);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [activeTab, fetchCancellations, fetchRefunds]);

  const cancellationColumns = [
    {
      key: 'order',
      title: 'Đơn hàng / Khách hàng',
      render: (req) => {
        const order = req.order_id;
        const customerName =
          req.user_id?.full_name || order?.customer_info?.full_name || '-';
        const phone = req.user_id?.phone || order?.customer_info?.phone || '';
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
              <span>-</span>
            )}
            <div style={{ fontSize: '12px', color: '#475569' }}>
              {customerName}
              {phone ? ` · ${phone}` : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'reason',
      title: 'Lý do hủy',
      render: (req) => (
        <div
          style={{
            maxWidth: '240px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontSize: '13px',
            color: '#334155',
          }}
          title={req.reason}
        >
          {req.reason}
        </div>
      ),
    },
    {
      key: 'fee',
      title: 'Phí hủy / Hoàn tiền',
      align: 'right',
      render: (req) => (
        <div style={{ fontSize: '12.5px' }}>
          <div style={{ color: '#dc2626', fontWeight: 600 }}>
            Phí: {req.approved_fee_percent ?? req.recommended_fee_percent ?? req.cancel_fee_percent}%
          </div>
          <div style={{ color: '#15803d', fontWeight: 700 }}>
            Hoàn:{' '}
            {formatCurrency(
              req.approved_refund_amount ??
                req.recommended_refund_amount ??
                req.estimated_refund_amount
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái duyệt',
      align: 'center',
      render: (req) => {
        const meta = CANCEL_REQUEST_STATUS_MAP[req.status] || {
          label: req.status,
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
      key: 'refund',
      title: 'Hoàn tiền',
      align: 'center',
      render: (req) => {
        if (!req.refund_id) return <span style={{ color: '#94a3b8', fontSize: '12px' }}>-</span>;
        const rfMeta = REFUND_STATUS_BADGE[req.refund_id.status] || {
          label: req.refund_id.status,
          bg: '#f1f5f9',
          color: '#475569',
        };
        return (
          <span
            style={{
              padding: '2px 8px',
              borderRadius: '999px',
              fontSize: '11.5px',
              fontWeight: 600,
              background: rfMeta.bg,
              color: rfMeta.color,
            }}
          >
            {rfMeta.label}
          </span>
        );
      },
    },
    {
      key: 'created_at',
      title: 'Ngày gửi',
      render: (req) => (
        <span style={{ fontSize: '12.5px', color: '#475569' }}>
          {formatDateTime(req.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      align: 'right',
      render: (req) => (
        <button
          type="button"
          onClick={() => navigate(`/admin/cancellations/${req._id}`)}
          style={{
            padding: '5px 10px',
            borderRadius: '6px',
            border: '1px solid #bfdbfe',
            background: '#eff6ff',
            color: '#1d4ed8',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          <Eye size={14} /> Xử lý / Chi tiết
        </button>
      ),
    },
  ];

  const refundColumns = [
    {
      key: 'order',
      title: 'Đơn hàng / Khách hàng',
      render: (rf) => {
        const order = rf.order_id;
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
                  fontSize: '13px',
                }}
              >
                {order.order_code || order._id}
              </button>
            ) : (
              <span>-</span>
            )}
            <div style={{ fontSize: '12px', color: '#475569' }}>
              {rf.user_id?.full_name || order?.customer_info?.full_name || '-'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'refund_amount',
      title: 'Số tiền hoàn',
      align: 'right',
      render: (rf) => (
        <strong style={{ color: '#15803d' }}>{formatCurrency(rf.refund_amount)}</strong>
      ),
    },
    {
      key: 'refund_method',
      title: 'Phương thức',
      render: (rf) => <span style={{ fontWeight: 600, fontSize: '13px' }}>{rf.refund_method}</span>,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (rf) => {
        const meta = REFUND_STATUS_BADGE[rf.status] || {
          label: rf.status,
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
            }}
          >
            {meta.label}
          </span>
        );
      },
    },
    {
      key: 'tx',
      title: 'Mã GD hoàn',
      render: (rf) => (
        <code style={{ fontSize: '12px' }}>{rf.zp_refund_id || rf.transaction_id || '-'}</code>
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày tạo',
      render: (rf) => (
        <span style={{ fontSize: '12.5px', color: '#475569' }}>
          {formatDateTime(rf.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Liên kết',
      align: 'right',
      render: (rf) =>
        rf.cancellation_request_id?._id ? (
          <button
            type="button"
            onClick={() => navigate(`/admin/cancellations/${rf.cancellation_request_id._id}`)}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#334155',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Xem yêu cầu hủy
          </button>
        ) : rf.order_id?._id ? (
          <button
            type="button"
            onClick={() => navigate(`/admin/orders/${rf.order_id._id}`)}
            style={{
              padding: '5px 10px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#334155',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Xem đơn hàng
          </button>
        ) : null,
    },
  ];

  const kpiCards = [
    {
      label: 'Chờ kiểm tra (Bước 1)',
      value: summary.pending_review,
      icon: Clock,
      bg: '#fef3c7',
      color: '#b45309',
    },
    {
      label: 'Đã kiểm tra · Chờ duyệt (Bước 2)',
      value: summary.reviewed,
      icon: ClipboardCheck,
      bg: '#e0f2fe',
      color: '#0369a1',
    },
    {
      label: 'Đã duyệt hủy',
      value: summary.approved,
      icon: CheckCircle2,
      bg: '#dcfce7',
      color: '#15803d',
    },
    {
      label: 'Đã từ chối',
      value: summary.rejected,
      icon: XCircle,
      bg: '#fee2e2',
      color: '#b91c1c',
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <RotateCcw size={24} color="var(--primary-color)" /> Hủy tour &amp; Hoàn tiền
          </span>
        }
        subtitle="Quy trình tiếp nhận, kiểm tra, phê duyệt hủy tour 2 bước và theo dõi hoàn tiền"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              activeTab === 'CANCELLATIONS'
                ? fetchCancellations(pagination.page)
                : fetchRefunds(refundPagination.page)
            }
          >
            <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
          </button>
        }
      />

      {/* KPI cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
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
                  width: '40px',
                  height: '40px',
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
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
                  {card.value}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
        <button
          type="button"
          onClick={() => setActiveTab('CANCELLATIONS')}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'transparent',
            fontWeight: activeTab === 'CANCELLATIONS' ? 700 : 500,
            color: activeTab === 'CANCELLATIONS' ? '#ea580c' : '#64748b',
            borderBottom: activeTab === 'CANCELLATIONS' ? '2px solid #ea580c' : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Yêu cầu hủy tour ({summary.total})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('REFUNDS')}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'transparent',
            fontWeight: activeTab === 'REFUNDS' ? 700 : 500,
            color: activeTab === 'REFUNDS' ? '#ea580c' : '#64748b',
            borderBottom: activeTab === 'REFUNDS' ? '2px solid #ea580c' : '2px solid transparent',
            cursor: 'pointer',
            fontSize: '14px',
          }}
        >
          Danh sách Hoàn tiền
        </button>
      </div>

      {activeTab === 'CANCELLATIONS' ? (
        <>
          <AdminFilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Tìm theo mã đơn hàng, tên/SĐT khách hoặc lý do hủy..."
            onSearchSubmit={() => fetchCancellations(1)}
            filters={[
              {
                key: 'status',
                label: 'Trạng thái',
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: '', label: 'Tất cả trạng thái' },
                  { value: 'PENDING_REVIEW', label: 'Chờ kiểm tra (B1)' },
                  { value: 'REVIEWED', label: 'Chờ phê duyệt (B2)' },
                  { value: 'APPROVED', label: 'Đã duyệt hủy' },
                  { value: 'REJECTED', label: 'Đã từ chối' },
                ],
              },
            ]}
            onClearFilters={() => {
              setSearch('');
              setStatusFilter('');
            }}
          />

          {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</div>}

          <AdminDataTable
            columns={cancellationColumns}
            data={items}
            loading={loading}
            emptyText="Chưa có yêu cầu hủy tour nào."
            currentPage={pagination.page}
            pageSize={pagination.limit}
            totalItems={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={(p) => fetchCancellations(p)}
          />
        </>
      ) : (
        <>
          <AdminFilterBar
            filters={[
              {
                key: 'refundStatus',
                label: 'Trạng thái hoàn tiền',
                value: refundStatusFilter,
                onChange: setRefundStatusFilter,
                options: [
                  { value: '', label: 'Tất cả trạng thái' },
                  { value: 'PENDING', label: 'Chờ xử lý' },
                  { value: 'PROCESSING', label: 'Đang hoàn tiền' },
                  { value: 'COMPLETED', label: 'Đã hoàn thành' },
                  { value: 'FAILED', label: 'Thất bại' },
                ],
              },
            ]}
            onClearFilters={() => setRefundStatusFilter('')}
          />

          {error && <div style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</div>}

          <AdminDataTable
            columns={refundColumns}
            data={refunds}
            loading={loading}
            emptyText="Chưa có giao dịch hoàn tiền nào."
            currentPage={refundPagination.page}
            pageSize={refundPagination.limit}
            totalItems={refundPagination.total}
            totalPages={refundPagination.totalPages}
            onPageChange={(p) => fetchRefunds(p)}
          />
        </>
      )}
    </div>
  );
}
