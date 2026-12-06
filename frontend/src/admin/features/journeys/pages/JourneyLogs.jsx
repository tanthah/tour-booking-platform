import { useState, useEffect } from 'react';
import { History } from 'lucide-react';
import { getJourneyLogsAdmin } from '../api/journeys.api';
import { LOG_ACTION_LABELS, formatDateTimeVN } from '../constants/journeyConstants';
import {
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function JourneyLogs({ journeyId }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchLogs() {
      try {
        setLoading(true);
        setError('');
        const params = { limit: 100 };
        if (actionFilter) params.action = actionFilter;
        const res = await getJourneyLogsAdmin(journeyId, params);
        if (!active) return;
        setLogs(res?.data?.items || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải lịch sử cập nhật.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchLogs();
    return () => {
      active = false;
    };
  }, [journeyId, actionFilter, reloadKey]);

  return (
    <div className="card">
      <div className="admin-panel-header">
        <h5 className="admin-card-title">
          <History size={18} className="admin-text-primary" /> Lịch sử cập nhật &amp; can thiệp
        </h5>

        <select
          className="form-control"
          style={{ maxWidth: '240px', padding: '6px 10px' }}
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="">Tất cả thao tác</option>
          {Object.entries(LOG_ACTION_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorState
          compact
          title="Không thể tải lịch sử cập nhật"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : loading ? (
        <LoadingState compact message="Đang tải lịch sử..." />
      ) : logs.length === 0 ? (
        <EmptyState compact title="Chưa có bản ghi lịch sử nào." />
      ) : (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Thao tác</th>
                <th>Điểm dừng</th>
                <th>Trước / Sau</th>
                <th>Lý do &amp; Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTimeVN(log.created_at)}</td>
                  <td>
                    <div className="admin-cell-strong">
                      {log.performed_by?.full_name || 'Hệ thống'}
                    </div>
                    <div className="admin-cell-sub">{log.performed_by?.email || ''}</div>
                  </td>
                  <td>
                    <StatusBadge tone="neutral" label={LOG_ACTION_LABELS[log.action] || log.action} />
                  </td>
                  <td>{log.stop_id?.name || '—'}</td>
                  <td style={{ maxWidth: '260px' }}>
                    {log.old_value && (
                      <div
                        className="admin-cell-sub admin-truncate-cell"
                        title={JSON.stringify(log.old_value)}
                      >
                        <strong>Trước:</strong> {JSON.stringify(log.old_value)}
                      </div>
                    )}
                    {log.new_value && (
                      <div
                        className="admin-truncate-cell"
                        style={{ fontSize: '0.8125rem' }}
                        title={JSON.stringify(log.new_value)}
                      >
                        <strong>Sau:</strong> {JSON.stringify(log.new_value)}
                      </div>
                    )}
                  </td>
                  <td style={{ maxWidth: '240px' }}>
                    <div>{log.reason || '—'}</div>
                    {log.note && <div className="admin-cell-sub">Ghi chú: {log.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default JourneyLogs;
