import { Link } from 'react-router-dom';
import {
  Edit2,
  Trash2,
  Eye,
  Send,
  Clock,
  CheckCircle,
  GitCompare,
  AlertTriangle,
} from 'lucide-react';
import { AdminDataTable, StatusBadge } from '../../../shared/components';
import { ARTICLE_STATUS_MAP } from '../api/news.api';

/**
 * Bảng danh sách bài viết quản trị (tách khỏi ArticleManagement.jsx để giữ trang < 300 dòng — MED-03).
 */
export default function ArticleTable({
  articles,
  loading,
  error,
  onRetry,
  pagination,
  onPageChange,
  hasPerm,
  onOpenHistory,
  onOpenCompare,
  onSubmitForReview,
  onOpenActionModal,
  onDelete,
}) {
  const columns = [
    {
      key: 'cover_image',
      title: 'Ảnh',
      width: '84px',
      align: 'center',
      render: (art) =>
        art.cover_image?.url ? (
          <img src={art.cover_image.url} alt="" className="admin-thumb-md" />
        ) : (
          <div className="admin-thumb-placeholder" />
        ),
    },
    {
      key: 'title_summary',
      title: 'Tiêu đề & Tóm tắt',
      render: (art) => {
        const draftStatus = art.draft_version?.status;
        const draftMeta = draftStatus ? ARTICLE_STATUS_MAP[draftStatus] : null;
        return (
          <div>
            <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginBottom: '4px' }}>
              <span className="admin-cell-strong">{art.title}</span>
              {art.status === 'PUBLISHED' && draftMeta && (
                <StatusBadge tone="warning" label={`Bản sửa: ${draftMeta.label}`} />
              )}
            </div>
            <div className="admin-cell-sub admin-truncate-cell" style={{ maxWidth: '380px' }}>
              {art.summary || 'Chưa có tóm tắt'}
            </div>
            {art.review_comment && art.status === 'CHANGES_REQUESTED' && (
              <div
                className="admin-row-gap-sm admin-text-danger"
                style={{ fontSize: '0.75rem', marginTop: '4px', fontWeight: 500, gap: '4px' }}
              >
                <AlertTriangle size={12} />
                <span>Phản hồi: {art.review_comment}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'category',
      title: 'Danh mục',
      width: '150px',
      render: (art) => <StatusBadge tone="neutral" label={art.category_id?.name || 'Chung'} />,
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '140px',
      align: 'center',
      render: (art) => <StatusBadge status={art.status} statusMap={ARTICLE_STATUS_MAP} />,
    },
    {
      key: 'view_count',
      title: 'Lượt xem',
      width: '90px',
      align: 'center',
      render: (art) => <span className="admin-cell-sub">{art.view_count || 0}</span>,
    },
    {
      key: 'created_at',
      title: 'Ngày tạo',
      width: '120px',
      render: (art) => (
        <span className="admin-cell-sub">
          {new Date(art.created_at).toLocaleDateString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '210px',
      align: 'center',
      render: (art) => {
        const draftStatus = art.status === 'PUBLISHED' ? art.draft_version?.status : null;
        const canSubmit =
          (['DRAFT', 'CHANGES_REQUESTED'].includes(art.status) ||
            ['DRAFT', 'CHANGES_REQUESTED'].includes(draftStatus)) &&
          hasPerm('article.update');
        const canApprove =
          (art.status === 'PENDING_REVIEW' || draftStatus === 'PENDING_REVIEW') &&
          hasPerm('article.review');
        const canPublish =
          (art.status === 'APPROVED' || draftStatus === 'APPROVED') &&
          hasPerm('article.publish');

        return (
          <div className="action-btns" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              className="icon-btn"
              title="Lịch sử duyệt bài"
              onClick={() => onOpenHistory(art)}
            >
              <Clock size={16} />
            </button>

            {art.status === 'PUBLISHED' && art.draft_version && (
              <button
                type="button"
                className="icon-btn edit"
                title="So sánh bản công khai và bản chỉnh sửa"
                onClick={() => onOpenCompare(art)}
              >
                <GitCompare size={16} />
              </button>
            )}

            {art.status === 'PUBLISHED' && (
              <a
                href={`/tin-tuc/${art.slug}`}
                target="_blank"
                rel="noreferrer"
                className="icon-btn view"
                title="Xem trên website"
              >
                <Eye size={16} />
              </a>
            )}

            {canSubmit && (
              <button
                type="button"
                className="icon-btn admin-text-accent"
                title={draftStatus ? 'Gửi duyệt bản chỉnh sửa' : 'Gửi duyệt bài'}
                onClick={() => onSubmitForReview(art)}
              >
                <Send size={16} />
              </button>
            )}

            {canApprove && (
              <button
                type="button"
                className="icon-btn admin-text-success"
                title={draftStatus ? 'Phê duyệt bản chỉnh sửa' : 'Phê duyệt bài'}
                onClick={() => onOpenActionModal(art, 'APPROVE')}
              >
                <CheckCircle size={16} />
              </button>
            )}

            {canPublish && (
              <button
                type="button"
                className="icon-btn admin-text-primary"
                title={draftStatus ? 'Xuất bản bản chỉnh sửa' : 'Xuất bản ngay'}
                onClick={() => onOpenActionModal(art, 'PUBLISH')}
              >
                <Send size={16} />
              </button>
            )}

            {hasPerm('article.update') && (
              <Link
                to={`/admin/articles/edit/${art._id}`}
                className="icon-btn edit"
                title="Chỉnh sửa bài viết"
              >
                <Edit2 size={16} />
              </Link>
            )}

            {hasPerm('article.manage') && (
              <button
                type="button"
                className="icon-btn delete"
                title="Xóa bài viết"
                onClick={() => onDelete(art)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <AdminDataTable
      columns={columns}
      data={articles}
      loading={loading}
      error={error}
      onRetry={onRetry}
      emptyText="Chưa có bài viết nào phù hợp."
      currentPage={pagination.page}
      pageSize={pagination.limit}
      totalItems={pagination.total}
      totalPages={pagination.totalPages}
      onPageChange={onPageChange}
    />
  );
}
