import { useCallback, useEffect, useState } from 'react';
import { Eye, Ban, RefreshCw } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import {
  AdminFilterBar,
  AdminDataTable,
  StatusBadge,
  ConfirmDialog,
  Can,
} from '../../../shared/components';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { CAMPAIGN_STATUS_MAP, EMAIL_SOURCE_BADGE_MAP } from '../constants/emailsConstants';
import { parseAdminError } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import CampaignDetailModal from './CampaignDetailModal';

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

export default function CampaignHistoryTab({ refreshSignal = 0, onQuotaChanged }) {
  const { showSuccess, showError } = useAdminFeedback();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [detailId, setDetailId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchCampaigns = useCallback(
    async (page = 1, silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await adminEmailsApi.listCampaigns({
          page,
          limit: 10,
          status: status || undefined,
          search: search.trim() || undefined,
        });
        setItems(res?.data?.items || []);
        setPagination(res?.data?.pagination || { page, limit: 10, total: 0, totalPages: 1 });
      } catch (err) {
        setError(parseAdminError(err, 'Không thể tải danh sách chiến dịch email.'));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [status, search]
  );

  useEffect(() => {
    fetchCampaigns(1);
  }, [fetchCampaigns, refreshSignal]);

  // Tự động làm mới mỗi 6 giây khi có chiến dịch đang QUEUED hoặc PROCESSING
  const hasInFlight = items.some((c) => c.status === 'QUEUED' || c.status === 'PROCESSING');
  useEffect(() => {
    if (!hasInFlight) return undefined;
    const timer = setInterval(() => {
      fetchCampaigns(pagination.page, true);
      onQuotaChanged?.();
    }, 6000);
    return () => clearInterval(timer);
  }, [hasInFlight, fetchCampaigns, pagination.page, onQuotaChanged]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await adminEmailsApi.cancelCampaign(cancelTarget._id);
      showSuccess(`Đã hủy chiến dịch "${cancelTarget.title}".`);
      setCancelTarget(null);
      fetchCampaigns(pagination.page);
      onQuotaChanged?.();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể hủy chiến dịch email.').message);
    } finally {
      setCancelling(false);
    }
  };

  const columns = [
    {
      key: 'title',
      title: 'Chiến dịch',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.title}</div>
          <div className="admin-cell-sub">{row.subject}</div>
        </div>
      ),
    },
    {
      key: 'sourceType',
      title: 'Nguồn nhận',
      width: '165px',
      render: (row) => (
        <StatusBadge status={row.sourceType} statusMap={EMAIL_SOURCE_BADGE_MAP} />
      ),
    },
    {
      key: 'progress',
      title: 'Tiến độ gửi',
      width: '210px',
      render: (row) => {
        const s = row.stats || { total: 0, sent: 0, failed: 0, skipped: 0, pending: 0 };
        const done = s.sent + s.failed + s.skipped;
        const pct = s.total > 0 ? Math.min(100, Math.round((done / s.total) * 100)) : 0;
        return (
          <div className="admin-stack-xs">
            <div className="admin-progress-track">
              <div
                className={`admin-progress-fill ${
                  row.status === 'COMPLETED' ? 'admin-progress-fill--complete' : ''
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="admin-cell-sub admin-tabular-nums">
              {s.sent}/{s.total} gửi · {s.failed} lỗi
              {s.pending > 0 ? ` · ${s.pending} chờ` : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} statusMap={CAMPAIGN_STATUS_MAP} />,
    },
    {
      key: 'createdBy',
      title: 'Người tạo',
      render: (row) => (
        <div>
          <div>{row.createdBy?.full_name || '—'}</div>
          <div className="admin-cell-sub admin-tabular-nums">{formatDateTime(row.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      align: 'right',
      width: '130px',
      render: (row) => {
        const canCancel = ['QUEUED', 'PROCESSING', 'PAUSED_QUOTA'].includes(row.status);
        return (
          <div className="action-buttons" style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="icon-btn"
              title="Xem chi tiết từng người nhận"
              onClick={() => setDetailId(row._id)}
            >
              <Eye size={16} />
            </button>
            {canCancel && (
              <Can permission={PERMISSIONS.EMAIL_SEND_MANUAL}>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  title="Hủy phần chưa gửi"
                  onClick={() => setCancelTarget(row)}
                >
                  <Ban size={16} />
                </button>
              </Can>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="admin-stack-md">
      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên chiến dịch hoặc tiêu đề..."
        onSearchSubmit={() => fetchCampaigns(1)}
        showSearchBtn
        filters={[
          {
            key: 'status',
            label: 'Trạng thái chiến dịch',
            placeholder: 'Tất cả trạng thái',
            value: status,
            onChange: (val) => setStatus(val),
            options: Object.entries(CAMPAIGN_STATUS_MAP).map(([val, cfg]) => ({
              value: val,
              label: cfg.label,
            })),
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setStatus('');
        }}
        extraActions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              fetchCampaigns(pagination.page);
              onQuotaChanged?.();
            }}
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
        onRetry={() => fetchCampaigns(pagination.page)}
        pagination={pagination}
        onPageChange={(nextPage) => fetchCampaigns(nextPage)}
        emptyText="Chưa có chiến dịch email nào."
      />

      <CampaignDetailModal campaignId={detailId} onClose={() => setDetailId(null)} />

      <ConfirmDialog
        show={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        variant="danger"
        title="Hủy chiến dịch Email?"
        description={
          cancelTarget
            ? `Các email đang chờ trong chiến dịch "${cancelTarget.title}" sẽ bị dừng gửi (các email đã gửi đi không thể thu hồi).`
            : ''
        }
        confirmText="Hủy chiến dịch"
      />
    </div>
  );
}
