import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  AlertTriangle,
  Eye,
  Inbox,
  ArrowLeft,
  RefreshCw,
  GitCompare,
  FilePlus,
  Clock,
} from 'lucide-react';
import articleService from '../api/news.api';
import ArticleReviewActionModal from '../components/ArticleReviewActionModal';
import ArticleHistoryModal from '../components/ArticleHistoryModal';
import VersionCompare from '../components/VersionCompare';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

function ArticleReviewQueue() {
  const { showSuccess } = useAdminFeedback();

  const [articles, setArticles] = useState([]);
  const [summary, setSummary] = useState({
    total_pending: 0,
    new_articles: 0,
    draft_revisions: 0,
    approved_waiting_publish: 0,
  });
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  // Modals
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await articleService.getActiveCategories();
        if (active) setCategories(res.data || []);
      } catch {
        // ignore category dropdown error
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadQueue() {
      try {
        setLoading(true);
        setError('');
        const res = await articleService.getReviewQueue({
          page,
          limit: 10,
          search,
          category_id: categoryId,
        });
        if (!active) return;
        const list = res.data?.articles || [];
        setArticles(list);
        if (res.data?.summary) {
          setSummary(res.data.summary);
        } else {
          const revisions = list.filter((a) => a.status === 'PUBLISHED' && Boolean(a.draft_version)).length;
          setSummary({
            total_pending: res.data?.pagination?.total ?? list.length,
            new_articles: list.length - revisions,
            draft_revisions: revisions,
            approved_waiting_publish: 0,
          });
        }
        setPagination(normalizePagination(res.data?.pagination, { page, limit: 10 }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải hàng đợi duyệt').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadQueue();
    return () => {
      active = false;
    };
  }, [page, search, categoryId, reloadKey]);

  const handleClearFilters = () => {
    setSearch('');
    setCategoryId('');
    setPage(1);
  };

  const handleOpenAction = (article, type) => {
    setSelectedArticle(article);
    setActionType(type);
    setShowActionModal(true);
  };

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
        const isDraftRevision = art.status === 'PUBLISHED' && Boolean(art.draft_version);
        const displayTitle = isDraftRevision ? art.draft_version.title || art.title : art.title;
        const displaySummary = isDraftRevision
          ? art.draft_version.summary || art.summary
          : art.summary;
        return (
          <div>
            <div
              className="admin-row-gap-sm"
              style={{ flexWrap: 'wrap', marginBottom: '4px' }}
            >
              <span className="admin-cell-strong">{displayTitle}</span>
              {isDraftRevision && (
                <StatusBadge tone="info" label="Bản chỉnh sửa bài đã xuất bản" />
              )}
            </div>
            <div className="admin-cell-sub admin-truncate-cell" style={{ maxWidth: '380px' }}>
              {displaySummary || 'Chưa có tóm tắt'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      title: 'Danh mục',
      width: '140px',
      render: (art) => <StatusBadge tone="info" label={art.category_id?.name || 'Chung'} />,
    },
    {
      key: 'author',
      title: 'Tác giả',
      width: '180px',
      render: (art) => (
        <div>
          <div className="admin-cell-strong">{art.created_by?.full_name || 'N/A'}</div>
          <div className="admin-cell-sub">{art.created_by?.email}</div>
        </div>
      ),
    },
    {
      key: 'submitted_at',
      title: 'Thời gian gửi',
      width: '150px',
      render: (art) => (
        <span className="admin-cell-sub">
          {art.submitted_at
            ? new Date(art.submitted_at).toLocaleString('vi-VN')
            : new Date(art.updated_at).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động duyệt',
      width: '210px',
      align: 'center',
      render: (art) => (
        <div className="admin-row-gap-sm" style={{ justifyContent: 'center', gap: '6px' }}>
          <Link
            to={`/admin/articles/edit/${art._id}`}
            className="icon-btn view"
            title="Xem chi tiết & Soạn thảo"
          >
            <Eye size={16} />
          </Link>
          {art.status === 'PUBLISHED' && art.draft_version && (
            <button
              type="button"
              className="icon-btn edit"
              title="So sánh bản công khai và bản chỉnh sửa"
              onClick={() => {
                setSelectedArticle(art);
                setShowCompareModal(true);
              }}
            >
              <GitCompare size={16} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleOpenAction(art, 'REQUEST_CHANGES')}
            title="Yêu cầu sửa"
          >
            <AlertTriangle size={13} /> Sửa
          </button>
          <button
            type="button"
            className="btn btn-success btn-sm"
            onClick={() => handleOpenAction(art, 'APPROVE')}
            title="Phê duyệt"
          >
            <CheckCircle size={13} /> Duyệt
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="article-review-queue-page pb-4">
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <Inbox size={24} className="admin-text-accent" />
            <span>Hàng đợi duyệt bài</span>
            <StatusBadge tone="warning" label={String(pagination.total)} />
          </span>
        }
        subtitle="Xem xét nội dung bài viết, yêu cầu biên tập viên chỉnh sửa hoặc phê duyệt xuất bản"
        actions={
          <>
            <Link to="/admin/articles" className="btn btn-secondary">
              <ArrowLeft size={16} /> <span>Quay lại</span>
            </Link>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Làm mới hàng đợi"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> <span>Làm mới</span>
            </button>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && articles.length === 0}
        items={[
          {
            key: 'total_pending',
            label: 'Tổng bài chờ duyệt',
            value: summary.total_pending,
            icon: Clock,
            tone: 'warning',
          },
          {
            key: 'new_articles',
            label: 'Bài viết mới chờ duyệt',
            value: summary.new_articles,
            icon: FilePlus,
            tone: 'primary',
          },
          {
            key: 'revisions',
            label: 'Bản chỉnh sửa bài đã đăng',
            value: summary.draft_revisions,
            icon: GitCompare,
            tone: 'info',
          },
          {
            key: 'approved',
            label: 'Đã duyệt chờ xuất bản',
            value: summary.approved_waiting_publish,
            icon: CheckCircle,
            tone: 'success',
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm kiếm theo tiêu đề bài viết..."
        filters={[
          {
            key: 'category',
            value: categoryId,
            onChange: (val) => {
              setCategoryId(val);
              setPage(1);
            },
            placeholder: '-- Tất cả danh mục --',
            options: categories.map((c) => ({ value: c._id, label: c.name })),
            width: '220px',
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <AdminDataTable
        columns={columns}
        data={articles}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Hàng đợi trống! Hiện tại không có bài viết nào cần duyệt."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
      />

      {showActionModal && (
        <ArticleReviewActionModal
          show={showActionModal}
          onHide={() => setShowActionModal(false)}
          article={selectedArticle}
          actionType={actionType}
          onSuccess={(msg) => {
            showSuccess(msg || 'Thao tác xét duyệt thành công');
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {showHistoryModal && (
        <ArticleHistoryModal
          show={showHistoryModal}
          onHide={() => setShowHistoryModal(false)}
          article={selectedArticle}
        />
      )}

      {showCompareModal && (
        <VersionCompare
          show={showCompareModal}
          onHide={() => setShowCompareModal(false)}
          article={selectedArticle}
        />
      )}
    </div>
  );
}

export default ArticleReviewQueue;
