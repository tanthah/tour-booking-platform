import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import { AdminFilterBar, AdminDataTable, StatusBadge } from '../../../shared/components';
import {
  DELIVERY_LOG_MODE_MAP,
  DELIVERY_LOG_STATUS_MAP,
} from '../constants/emailsConstants';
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

export default function DeliveryLogsTab({ refreshSignal = 0 }) {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [mode, setMode] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchLogs = useCallback(
    async (page = 1, searchOverride) => {
      const effectiveSearch = searchOverride !== undefined ? searchOverride : debouncedSearch;
      setLoading(true);
      setError(null);
      try {
        const res = await adminEmailsApi.listLogs({
          page,
          limit: 20,
          mode: mode || undefined,
          status: status || undefined,
          search: effectiveSearch.trim() || undefined,
        });
        setItems(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 20, total: 0, totalPages: 1 });
      } catch (err) {
        setError(parseAdminError(err, 'Không thể tải nhật ký gửi email.'));
      } finally {
        setLoading(false);
      }
    },
    [mode, status, debouncedSearch]
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs, refreshSignal]);

  const columns = [
    {
      key: 'recipientEmail',
      title: 'Người nhận',
      render: (row) => (
        <div>
          <div className="admin-mono">{row.recipientEmail}</div>
          {row.recipientName && <div className="admin-cell-sub">{row.recipientName}</div>}
        </div>
      ),
    },
    {
      key: 'subject',
      title: 'Tiêu đề & Nguồn',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 500 }}>{row.subject}</div>
          <div className="admin-cell-sub">
            {row.campaignId?.title
              ? `Chiến dịch: ${row.campaignId.title}`
              : row.eventType || 'Hệ thống'}
          </div>
        </div>
      ),
    },
    {
      key: 'mode',
      title: 'Loại',
      render: (row) => <StatusBadge status={row.mode} statusMap={DELIVERY_LOG_MODE_MAP} />,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} statusMap={DELIVERY_LOG_STATUS_MAP} />,
    },
    {
      key: 'createdAt',
      title: 'Thời gian',
      render: (row) => (
        <span className="admin-tabular-nums">{formatDateTime(row.sentAt || row.createdAt)}</span>
      ),
    },
    {
      key: 'errorMessage',
      title: 'Chi tiết lỗi',
      render: (row) => <span className="admin-cell-sub">{row.errorMessage || '—'}</span>,
    },
  ];

  return (
    <div className="admin-stack-md">
      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo email người nhận, tiêu đề, mã sự kiện..."
        onSearchSubmit={() => {
          setDebouncedSearch(search);
          fetchLogs(1, search);
        }}
        showSearchBtn
        filters={[
          {
            key: 'mode',
            label: 'Loại email',
            placeholder: 'Tất cả loại',
            value: mode,
            onChange: setMode,
            options: Object.entries(DELIVERY_LOG_MODE_MAP).map(([val, cfg]) => ({
              value: val,
              label: cfg.label,
            })),
          },
          {
            key: 'status',
            label: 'Trạng thái gửi',
            placeholder: 'Tất cả trạng thái',
            value: status,
            onChange: setStatus,
            options: Object.entries(DELIVERY_LOG_STATUS_MAP).map(([val, cfg]) => ({
              value: val,
              label: cfg.label,
            })),
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setDebouncedSearch('');
          setMode('');
          setStatus('');
        }}
        extraActions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchLogs(pagination.page)}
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
        onRetry={() => fetchLogs(pagination.page)}
        pagination={pagination}
        onPageChange={(nextPage) => fetchLogs(nextPage)}
        emptyText="Chưa có nhật ký gửi email nào."
      />
    </div>
  );
}
