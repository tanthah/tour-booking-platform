import { useState, useEffect } from 'react';
import { Clock, MessageSquare, CheckCircle, AlertTriangle, Send, Archive } from 'lucide-react';
import articleService from '../api/news.api';
import {
  AdminModal,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

const ACTION_META = {
  SUBMITTED: { label: 'Gửi duyệt bài', Icon: Send, tone: 'warning', iconClass: 'admin-text-accent' },
  APPROVED: { label: 'Phê duyệt', Icon: CheckCircle, tone: 'success', iconClass: 'admin-text-success' },
  CHANGES_REQUESTED: {
    label: 'Yêu cầu chỉnh sửa',
    Icon: AlertTriangle,
    tone: 'danger',
    iconClass: 'admin-text-danger',
  },
  PUBLISHED: { label: 'Xuất bản', Icon: CheckCircle, tone: 'primary', iconClass: 'admin-text-primary' },
  ARCHIVED: { label: 'Lưu trữ', Icon: Archive, tone: 'neutral', iconClass: 'admin-text-muted' },
  ASSIGNED: { label: 'Phân công', Icon: Clock, tone: 'info', iconClass: 'admin-text-primary' },
  UNASSIGNED: { label: 'Hủy phân công', Icon: Clock, tone: 'neutral', iconClass: 'admin-text-muted' },
};

function ArticleHistoryModal({ show, onHide, article }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const articleId = article?._id;

  useEffect(() => {
    if (!show || !articleId) return;
    let active = true;
    async function fetchHistory() {
      try {
        setLoading(true);
        setError('');
        const res = await articleService.getReviewHistory(articleId);
        if (!active) return;
        setHistory(res.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải lịch sử duyệt bài').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchHistory();
    return () => {
      active = false;
    };
  }, [show, articleId, reloadKey]);

  return (
    <AdminModal
      show={show}
      onClose={onHide}
      size="lg"
      title={
        <span className="admin-row-gap-sm">
          <Clock size={18} className="admin-text-primary" />
          <span>Lịch sử duyệt bài: {article?.title}</span>
        </span>
      }
      footer={
        <button type="button" className="btn btn-secondary btn-sm" onClick={onHide}>
          Đóng
        </button>
      }
    >
      {loading ? (
        <LoadingState compact message="Đang tải lịch sử..." />
      ) : error ? (
        <ErrorState
          compact
          title="Không thể tải lịch sử duyệt bài"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : history.length === 0 ? (
        <EmptyState compact title="Chưa có ghi nhận xét duyệt nào cho bài viết này." />
      ) : (
        <div className="admin-stack-sm">
          {history.map((item) => {
            const meta = ACTION_META[item.action] || {
              label: item.action,
              Icon: Clock,
              tone: 'neutral',
              iconClass: 'admin-text-muted',
            };
            const IconComp = meta.Icon;
            return (
              <div key={item._id} className="admin-subcard admin-subcard--muted">
                <div className="admin-kv-row" style={{ flexWrap: 'wrap', marginBottom: '6px' }}>
                  <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
                    <IconComp size={15} className={meta.iconClass} />
                    <StatusBadge tone={meta.tone} label={meta.label} />
                    <span className="admin-cell-strong" style={{ fontSize: '0.85rem' }}>
                      {item.reviewer_id?.full_name || item.reviewer_id?.email || 'Hệ thống'}
                    </span>
                  </div>
                  <span className="admin-cell-sub">
                    {new Date(item.created_at).toLocaleString('vi-VN')}
                  </span>
                </div>
                {item.comment && (
                  <div
                    className="admin-subcard admin-row-gap-sm"
                    style={{ fontSize: '0.8125rem', alignItems: 'flex-start', marginTop: '4px' }}
                  >
                    <MessageSquare size={14} className="admin-text-muted" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{item.comment}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminModal>
  );
}

export default ArticleHistoryModal;
