import { Link } from 'react-router-dom';
import { Edit2, Trash2, Eye, Send, Clock, CheckCircle, GitCompare } from 'lucide-react';
import { AdminDataTable, StatusBadge } from '../../../shared/components';
import { ARTICLE_STATUS_MAP } from '../api/news.api';

/**
 * Bảng danh sách bài viết quản trị (tách khỏi ArticleManagement.jsx để giữ trang < 300 dòng — MED-03).
 */
export default function ArticleTable({
  articles,
  loading,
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
      width: '80px',
      align: 'center',
      render: (art) =>
        art.cover_image?.url ? (
          <img
            src={art.cover_image.url}
            alt=""
            style={{ width: '60px', height: '42px', objectFit: 'cover', borderRadius: '4px', border: '1px solid #e2e8f0' }}
          />
        ) : (
          <div
            style={{
              width: '60px',
              height: '42px',
              backgroundColor: '#f1f5f9',
              borderRadius: '4px',
              fontSize: '11px',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            No img
          </div>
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
            <div className="d-flex align-items-center flex-wrap gap-2" style={{ marginBottom: '4px' }}>
              <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{art.title}</span>
              {art.status === 'PUBLISHED' && draftMeta && (
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 7px',
                    borderRadius: '999px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    fontWeight: 600,
                  }}
                >
                  Bản sửa: {draftMeta.label}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
                maxWidth: '380px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {art.summary || 'Chưa có tóm tắt'}
            </div>
            {art.review_comment && art.status === 'CHANGES_REQUESTED' && (
              <div style={{ fontSize: '11.5px', color: '#dc2626', marginTop: '4px', fontWeight: 500 }}>
                ⚠️ Phản hồi: {art.review_comment}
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
      render: (art) => (
        <span
          style={{
            padding: '3px 8px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '4px',
            fontSize: '12px',
            fontWeight: 500,
          }}
        >
          {art.category_id?.name || 'Chung'}
        </span>
      ),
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
      render: (art) => (
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{art.view_count || 0}</span>
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày tạo',
      width: '120px',
      render: (art) => (
        <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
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
                className="icon-btn"
                title="So sánh bản công khai và bản chỉnh sửa"
                onClick={() => onOpenCompare(art)}
                style={{ color: '#7c3aed' }}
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
                className="icon-btn"
                title={draftStatus ? 'Gửi duyệt bản chỉnh sửa' : 'Gửi duyệt bài'}
                onClick={() => onSubmitForReview(art)}
                style={{ color: '#d97706' }}
              >
                <Send size={16} />
              </button>
            )}

            {canApprove && (
              <button
                type="button"
                className="icon-btn"
                title={draftStatus ? 'Phê duyệt bản chỉnh sửa' : 'Phê duyệt bài'}
                onClick={() => onOpenActionModal(art, 'APPROVE')}
                style={{ color: '#16a34a' }}
              >
                <CheckCircle size={16} />
              </button>
            )}

            {canPublish && (
              <button
                type="button"
                className="icon-btn"
                title={draftStatus ? 'Xuất bản bản chỉnh sửa' : 'Xuất bản ngay'}
                onClick={() => onOpenActionModal(art, 'PUBLISH')}
                style={{ color: '#2563eb' }}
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
      emptyText="Chưa có bài viết nào phù hợp."
      currentPage={pagination.page}
      pageSize={pagination.limit}
      totalItems={pagination.total}
      totalPages={pagination.totalPages}
      onPageChange={onPageChange}
    />
  );
}
