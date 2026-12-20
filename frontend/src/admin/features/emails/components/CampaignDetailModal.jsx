import { useCallback, useEffect, useState } from 'react';
import adminEmailsApi from '../api/emails.api';
import { AdminModal, AdminDataTable, StatusBadge } from '../../../shared/components';
import {
  CAMPAIGN_STATUS_MAP,
  DELIVERY_LOG_STATUS_MAP,
  EMAIL_SOURCE_BADGE_MAP,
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

export default function CampaignDetailModal({ campaignId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadDetail = useCallback(async (targetPage = 1, targetStatus = '') => {
    if (!campaignId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminEmailsApi.getCampaignDetail(campaignId, {
        page: targetPage,
        limit: 15,
        status: targetStatus || undefined,
      });
      setDetail(res?.data || null);
      setPage(targetPage);
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải chi tiết chiến dịch.'));
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    if (campaignId) {
      setStatusFilter('');
      loadDetail(1, '');
    } else {
      setDetail(null);
    }
  }, [campaignId, loadDetail]);

  const campaign = detail?.campaign;
  const stats = campaign?.stats || { total: 0, sent: 0, failed: 0, pending: 0, skipped: 0 };
  const processed = stats.sent + stats.failed + stats.skipped;
  const percent = stats.total > 0 ? Math.min(100, Math.round((processed / stats.total) * 100)) : 0;

  const columns = [
    {
      key: 'recipientEmail',
      title: 'Email người nhận',
      render: (row) => (
        <div>
          <div className="admin-mono">{row.recipientEmail}</div>
          {row.recipientName && <div className="admin-cell-sub">{row.recipientName}</div>}
        </div>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} statusMap={DELIVERY_LOG_STATUS_MAP} />,
    },
    {
      key: 'sentAt',
      title: 'Thời điểm gửi',
      render: (row) => <span className="admin-tabular-nums">{formatDateTime(row.sentAt)}</span>,
    },
    {
      key: 'errorMessage',
      title: 'Ghi chú / Lỗi',
      render: (row) => (
        <span className="admin-cell-sub">{row.errorMessage || (row.status === 'SENT' ? 'Thành công' : '—')}</span>
      ),
    },
  ];

  return (
    <AdminModal
      show={Boolean(campaignId)}
      onClose={onClose}
      size="lg"
      title={campaign?.title || 'Chi tiết chiến dịch Email'}
      subtitle={campaign?.subject || ''}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Đóng
        </button>
      }
    >
      <div className="admin-stack-md">
        {campaign && (
          <div className="admin-subcard admin-stack-sm">
            <div className="admin-row-between" style={{ flexWrap: 'wrap', gap: '8px' }}>
              <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
                <StatusBadge status={campaign.status} statusMap={CAMPAIGN_STATUS_MAP} />
                {campaign.sourceType && (
                  <StatusBadge status={campaign.sourceType} statusMap={EMAIL_SOURCE_BADGE_MAP} />
                )}
              </div>
              <div className="admin-cell-sub admin-tabular-nums">
                Tạo lúc: {formatDateTime(campaign.createdAt)} · Người tạo:{' '}
                <strong>{campaign.createdBy?.full_name || '—'}</strong>
              </div>
            </div>

            <div className="admin-progress-track">
              <div
                className={`admin-progress-fill ${
                  campaign.status === 'COMPLETED' ? 'admin-progress-fill--complete' : ''
                }`}
                style={{ width: `${percent}%` }}
              />
            </div>

            <div className="admin-row-gap-md admin-tabular-nums" style={{ flexWrap: 'wrap', fontSize: '0.85rem' }}>
              <span>Tổng: <strong>{stats.total}</strong></span>
              <span>Đã gửi: <strong>{stats.sent}</strong></span>
              <span>Đang chờ: <strong>{stats.pending}</strong></span>
              <span>Thất bại: <strong>{stats.failed}</strong></span>
              <span>Bỏ qua: <strong>{stats.skipped}</strong></span>
            </div>
          </div>
        )}

        <div className="admin-row-between">
          <div className="form-label" style={{ margin: 0 }}>
            Danh sách gửi từng người nhận
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', minWidth: '170px' }}
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              loadDetail(1, next);
            }}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="SENT">Đã gửi</option>
            <option value="PENDING">Đang chờ</option>
            <option value="FAILED">Thất bại</option>
            <option value="SKIPPED">Bỏ qua</option>
          </select>
        </div>

        <AdminDataTable
          columns={columns}
          data={detail?.logs || []}
          loading={loading}
          error={error}
          onRetry={() => loadDetail(page, statusFilter)}
          pagination={detail?.pagination}
          onPageChange={(nextPage) => loadDetail(nextPage, statusFilter)}
          emptyText="Chưa có bản ghi người nhận nào."
        />
      </div>
    </AdminModal>
  );
}
