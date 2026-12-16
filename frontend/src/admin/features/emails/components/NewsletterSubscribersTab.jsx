import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import { AdminFilterBar, AdminDataTable, StatusBadge } from '../../../shared/components';
import { NEWSLETTER_STATUS_MAP } from '../constants/emailsConstants';
import { parseAdminError } from '../../../shared/lib/error-handler';

function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NewsletterSubscribersTab({ refreshSignal = 0 }) {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, unsubscribed: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchSubscribers = useCallback(
    async (page = 1, searchOverride) => {
      const effectiveSearch = searchOverride !== undefined ? searchOverride : debouncedSearch;
      setLoading(true);
      setError(null);
      try {
        const res = await adminEmailsApi.listSubscribers({
          page,
          limit: 20,
          status: status || undefined,
          search: effectiveSearch.trim() || undefined,
        });
        setItems(res?.data?.items || []);
        setSummary(res?.data?.summary || { total: 0, active: 0, unsubscribed: 0 });
        setPagination(res?.data?.pagination || { page, limit: 20, total: 0, totalPages: 1 });
      } catch (err) {
        setError(parseAdminError(err, 'Không thể tải danh sách người đăng ký nhận tin.'));
      } finally {
        setLoading(false);
      }
    },
    [status, debouncedSearch]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      fetchSubscribers(1);
    });
    return () => cancelAnimationFrame(id);
  }, [fetchSubscribers, refreshSignal]);

  const columns = [
    {
      key: 'email',
      title: 'Email',
      render: (row) => <span className="admin-mono">{row.email}</span>,
    },
    {
      key: 'fullName',
      title: 'Họ tên',
      render: (row) => row.fullName || '—',
    },
    {
      key: 'source',
      title: 'Nguồn đăng ký',
      render: (row) => <span className="admin-cell-sub">{row.source || 'footer'}</span>,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} statusMap={NEWSLETTER_STATUS_MAP} />,
    },
    {
      key: 'subscribedAt',
      title: 'Ngày đăng ký',
      render: (row) => (
        <span className="admin-tabular-nums">{formatDateTime(row.subscribedAt)}</span>
      ),
    },
  ];

  return (
    <div className="admin-stack-md">
      <div className="admin-cell-sub admin-tabular-nums">
        Tổng đăng ký: <strong>{summary.total}</strong> · Đang nhận tin:{' '}
        <strong>{summary.active}</strong> · Đã hủy: <strong>{summary.unsubscribed}</strong>
      </div>

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo email hoặc tên người đăng ký..."
        onSearchSubmit={() => {
          setDebouncedSearch(search);
          fetchSubscribers(1, search);
        }}
        showSearchBtn
        filters={[
          {
            key: 'status',
            label: 'Trạng thái',
            placeholder: 'Tất cả trạng thái',
            value: status,
            onChange: setStatus,
            options: Object.entries(NEWSLETTER_STATUS_MAP).map(([val, cfg]) => ({
              value: val,
              label: cfg.label,
            })),
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setDebouncedSearch('');
          setStatus('');
        }}
        extraActions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchSubscribers(pagination.page)}
          >
            <RefreshCw size={15} />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        onRetry={() => fetchSubscribers(pagination.page)}
        pagination={pagination}
        onPageChange={(nextPage) => fetchSubscribers(nextPage)}
        emptyText="Chưa có khách hàng nào đăng ký nhận bản tin."
      />
    </div>
  );
}
