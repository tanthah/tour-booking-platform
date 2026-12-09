import { useState, useEffect } from 'react';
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
import {
  CANCEL_REQUEST_STATUS_MAP,
  REFUND_STATUS_BADGE,
} from '../constants/cancellationsConstants';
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
  pending_review: 0,
  reviewed: 0,
  approved: 0,
  rejected: 0,
  total: 0,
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
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [cancelPage, setCancelPage] = useState(1);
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
  const [refundPage, setRefundPage] = useState(1);
  const [refundPagination, setRefundPagination] = useState({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [refundStatusFilter, setRefundStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        if (activeTab === 'CANCELLATIONS') {
          const params = { page: cancelPage, limit: 15 };
          if (search.trim()) params.search = search.trim();
          if (statusFilter) params.status = statusFilter;

          const res = await adminCancellationsApi.listCancellations(params);
          if (!active) return;
          const data = res?.data || {};
          setItems(data.items || []);
          setSummary(data.summary || EMPTY_SUMMARY);
          setPagination(normalizePagination(data.pagination, { page: cancelPage, limit: 15 }));
        } else {
          const params = { page: refundPage, limit: 15 };
          if (refundStatusFilter) params.status = refundStatusFilter;

          const res = await adminCancellationsApi.listRefunds(params);
          if (!active) return;
          const data = res?.data || {};
          setRefunds(data.refunds || []);
          setRefundPagination(
            normalizePagination(data.pagination, { page: refundPage, limit: 15 }),
          );
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        const fallback =
          activeTab === 'CANCELLATIONS'
            ? 'Không thể tải danh sách yêu cầu hủy tour'
            : 'Không thể tải danh sách hoàn tiền';
        setError(parseAdminError(err, fallback).message);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [activeTab, cancelPage, search, statusFilter, refundPage, refundStatusFilter, reloadKey]);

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
        <div className="admin-truncate-cell" title={req.reason}>
          {req.reason}
        </div>
      ),
    },
    {
      key: 'fee',
      title: 'Phí hủy / Hoàn tiền',
      align: 'right',
      render: (req) => (
        <div style={{ fontSize: '0.8125rem' }}>
          <div className="admin-price-danger">
            Phí:{' '}
            {req.approved_fee_percent ?? req.recommended_fee_percent ?? req.cancel_fee_percent}%
          </div>
          <div className="admin-cell-strong admin-text-success">
            Hoàn:{' '}
            {formatCurrency(
              req.approved_refund_amount ??
                req.recommended_refund_amount ??
                req.estimated_refund_amount,
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái duyệt',
      align: 'center',
      render: (req) => (
        <StatusBadge status={req.status} statusMap={CANCEL_REQUEST_STATUS_MAP} />
      ),
    },
    {
      key: 'refund',
      title: 'Hoàn tiền',
      align: 'center',
      render: (req) => {
        if (!req.refund_id) return <span className="admin-text-muted">-</span>;
        return <StatusBadge status={req.refund_id.status} statusMap={REFUND_STATUS_BADGE} />;
      },
    },
    {
      key: 'created_at',
      title: 'Ngày gửi',
      render: (req) => <span className="admin-cell-sub">{formatDateTime(req.created_at)}</span>,
    },
    {
      key: 'actions',
      title: 'Thao tác',
      align: 'right',
      render: (req) => (
        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() => navigate(`/admin/cancellations/${req._id}`)}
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
                className="admin-link-btn"
                onClick={() => navigate(`/admin/orders/${order._id}`)}
              >
                {order.order_code || order._id}
              </button>
            ) : (
              <span className="admin-text-muted">-</span>
            )}
            <div className="admin-cell-sub">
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
        <strong className="admin-text-success">{formatCurrency(rf.refund_amount)}</strong>
      ),
    },
    {
      key: 'refund_method',
      title: 'Phương thức',
      render: (rf) => <span className="admin-cell-strong">{rf.refund_method}</span>,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      align: 'center',
      render: (rf) => <StatusBadge status={rf.status} statusMap={REFUND_STATUS_BADGE} />,
    },
    {
      key: 'tx',
      title: 'Mã GD hoàn',
      render: (rf) => (
        <code className="admin-code-text">{rf.zp_refund_id || rf.transaction_id || '-'}</code>
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày tạo',
      render: (rf) => <span className="admin-cell-sub">{formatDateTime(rf.created_at)}</span>,
    },
    {
      key: 'actions',
      title: 'Liên kết',
      align: 'right',
      render: (rf) =>
        rf.cancellation_request_id?._id ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/cancellations/${rf.cancellation_request_id._id}`)}
          >
            Xem yêu cầu hủy
          </button>
        ) : rf.order_id?._id ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/orders/${rf.order_id._id}`)}
          >
            Xem đơn hàng
          </button>
        ) : null,
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <RotateCcw size={24} className="admin-text-primary" /> Hủy tour &amp; Hoàn tiền
          </span>
        }
        subtitle="Quy trình tiếp nhận, kiểm tra, phê duyệt hủy tour 2 bước và theo dõi hoàn tiền"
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
            key: 'pending_review',
            label: 'Chờ kiểm tra (Bước 1)',
            value: summary.pending_review,
            icon: Clock,
            tone: 'warning',
            active: activeTab === 'CANCELLATIONS' && statusFilter === 'PENDING_REVIEW',
            onClick: () => {
              setActiveTab('CANCELLATIONS');
              setStatusFilter(statusFilter === 'PENDING_REVIEW' ? '' : 'PENDING_REVIEW');
              setCancelPage(1);
            },
          },
          {
            key: 'reviewed',
            label: 'Đã kiểm tra · Chờ duyệt (Bước 2)',
            value: summary.reviewed,
            icon: ClipboardCheck,
            tone: 'info',
            active: activeTab === 'CANCELLATIONS' && statusFilter === 'REVIEWED',
            onClick: () => {
              setActiveTab('CANCELLATIONS');
              setStatusFilter(statusFilter === 'REVIEWED' ? '' : 'REVIEWED');
              setCancelPage(1);
            },
          },
          {
            key: 'approved',
            label: 'Đã duyệt hủy',
            value: summary.approved,
            icon: CheckCircle2,
            tone: 'success',
            active: activeTab === 'CANCELLATIONS' && statusFilter === 'APPROVED',
            onClick: () => {
              setActiveTab('CANCELLATIONS');
              setStatusFilter(statusFilter === 'APPROVED' ? '' : 'APPROVED');
              setCancelPage(1);
            },
          },
          {
            key: 'rejected',
            label: 'Đã từ chối',
            value: summary.rejected,
            icon: XCircle,
            tone: 'danger',
            active: activeTab === 'CANCELLATIONS' && statusFilter === 'REJECTED',
            onClick: () => {
              setActiveTab('CANCELLATIONS');
              setStatusFilter(statusFilter === 'REJECTED' ? '' : 'REJECTED');
              setCancelPage(1);
            },
          },
        ]}
      />

      <div className="admin-tabs" style={{ marginBottom: '16px' }}>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'CANCELLATIONS' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('CANCELLATIONS')}
        >
          Yêu cầu hủy tour ({summary.total})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${activeTab === 'REFUNDS' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('REFUNDS')}
        >
          Danh sách Hoàn tiền
        </button>
      </div>

      {activeTab === 'CANCELLATIONS' ? (
        <>
          <AdminFilterBar
            searchValue={search}
            onSearchChange={(val) => {
              setSearch(val);
              setCancelPage(1);
            }}
            searchPlaceholder="Tìm theo mã đơn hàng, tên/SĐT khách hoặc lý do hủy..."
            onSearchSubmit={() => {
              setCancelPage(1);
              setReloadKey((k) => k + 1);
            }}
            filters={[
              {
                key: 'status',
                label: 'Trạng thái',
                value: statusFilter,
                onChange: (val) => {
                  setStatusFilter(val);
                  setCancelPage(1);
                },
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
              setCancelPage(1);
            }}
          />

          <AdminDataTable
            columns={cancellationColumns}
            data={items}
            loading={loading}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
            emptyText="Chưa có yêu cầu hủy tour nào."
            currentPage={pagination.page}
            pageSize={pagination.limit}
            totalItems={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={(p) => setCancelPage(p)}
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
                onChange: (val) => {
                  setRefundStatusFilter(val);
                  setRefundPage(1);
                },
                options: [
                  { value: '', label: 'Tất cả trạng thái' },
                  { value: 'PENDING', label: 'Chờ xử lý' },
                  { value: 'PROCESSING', label: 'Đang hoàn tiền' },
                  { value: 'COMPLETED', label: 'Đã hoàn thành' },
                  { value: 'FAILED', label: 'Thất bại' },
                ],
              },
            ]}
            onClearFilters={() => {
              setRefundStatusFilter('');
              setRefundPage(1);
            }}
          />

          <AdminDataTable
            columns={refundColumns}
            data={refunds}
            loading={loading}
            error={error}
            onRetry={() => setReloadKey((k) => k + 1)}
            emptyText="Chưa có giao dịch hoàn tiền nào."
            currentPage={refundPagination.page}
            pageSize={refundPagination.limit}
            totalItems={refundPagination.total}
            totalPages={refundPagination.totalPages}
            onPageChange={(p) => setRefundPage(p)}
          />
        </>
      )}
    </div>
  );
}
