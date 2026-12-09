import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Inbox, RefreshCw, FileText, CheckCircle2, Clock, Edit3 } from 'lucide-react';
import newsApi from '../api/news.api';
import ArticleTable from '../components/ArticleTable';
import ArticleReviewActionModal from '../components/ArticleReviewActionModal';
import ArticleHistoryModal from '../components/ArticleHistoryModal';
import VersionCompare from '../components/VersionCompare';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminSummaryCards,
  ConfirmDialog,
} from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

function ArticleManagement() {
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [articles, setArticles] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    published: 0,
    pending_review: 0,
    draft: 0,
    changes_requested: 0,
    approved: 0,
    archived: 0,
  });
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [confirmState, setConfirmState] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await newsApi.getActiveCategories();
        if (active) setCategories(res.data || []);
      } catch {
        // ignore category dropdown load error
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadArticles() {
      try {
        setLoading(true);
        setError('');
        const res = await newsApi.getArticles({
          page,
          limit: 10,
          search,
          status,
          category_id: categoryId,
        });
        if (!active) return;
        const list = res.data?.articles || [];
        setArticles(list);
        if (res.data?.summary) {
          setSummary(res.data.summary);
        } else {
          setSummary({
            total: res.data?.pagination?.total ?? list.length,
            published: list.filter((a) => a.status === 'PUBLISHED').length,
            pending_review: list.filter((a) => a.status === 'PENDING_REVIEW').length,
            draft: list.filter((a) => a.status === 'DRAFT').length,
            changes_requested: list.filter((a) => a.status === 'CHANGES_REQUESTED').length,
            approved: list.filter((a) => a.status === 'APPROVED').length,
            archived: list.filter((a) => a.status === 'ARCHIVED').length,
          });
        }
        setPagination(normalizePagination(res.data?.pagination, { page, limit: 10 }));
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách bài viết').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadArticles();
    return () => {
      active = false;
    };
  }, [page, search, status, categoryId, reloadKey]);

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setCategoryId('');
    setPage(1);
  };

  const handleRequestSubmitForReview = (art) => {
    setConfirmState({
      title: 'Gửi duyệt bài viết',
      message: `Gửi bài viết "${art.title}" sang hàng đợi phê duyệt?`,
      confirmText: 'Gửi duyệt',
      variant: 'primary',
      onConfirm: async () => {
        try {
          setActionBusy(true);
          await newsApi.submitForReview(art._id);
          showSuccess('Đã gửi bài viết sang hàng đợi duyệt');
          setConfirmState(null);
          setReloadKey((k) => k + 1);
        } catch (err) {
          showError(parseAdminError(err, 'Gửi duyệt thất bại').message);
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  const handleRequestDelete = (art) => {
    setConfirmState({
      title: 'Xóa bài viết',
      message: `Bạn có chắc chắn muốn xóa bài viết "${art.title}"?`,
      confirmText: 'Xóa bài viết',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setActionBusy(true);
          await newsApi.deleteArticle(art._id);
          showSuccess('Xóa bài viết thành công');
          setConfirmState(null);
          setReloadKey((k) => k + 1);
        } catch (err) {
          showError(parseAdminError(err, 'Xóa bài viết thất bại').message);
        } finally {
          setActionBusy(false);
        }
      },
    });
  };

  return (
    <div className="articles-management-page pb-4">
      <AdminPageHeader
        title="Quản lý Tin tức Du lịch"
        subtitle="Biên tập, phê duyệt và xuất bản các bài viết trên hệ thống"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              <span>Làm mới</span>
            </button>
            {hasPerm('article.review') && (
              <Link
                to="/admin/articles/review-queue"
                className="btn btn-secondary"
                title="Hàng đợi duyệt bài"
              >
                <Inbox size={16} className="admin-text-accent" />
                <span>Hàng đợi duyệt bài</span>
              </Link>
            )}
            {hasPerm('article.create') && (
              <Link to="/admin/articles/create" className="btn btn-primary">
                <Plus size={18} />
                <span>Soạn bài viết mới</span>
              </Link>
            )}
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && articles.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng bài viết',
            value: summary.total,
            subtext: summary.approved > 0 ? `${summary.approved} đã duyệt chờ đăng` : 'Toàn hệ thống',
            icon: FileText,
            tone: 'primary',
            active: status === '',
            onClick: () => {
              setStatus('');
              setPage(1);
            },
          },
          {
            key: 'published',
            label: 'Đã xuất bản',
            value: summary.published,
            icon: CheckCircle2,
            tone: 'success',
            active: status === 'PUBLISHED',
            onClick: () => {
              setStatus(status === 'PUBLISHED' ? '' : 'PUBLISHED');
              setPage(1);
            },
          },
          {
            key: 'pending',
            label: 'Chờ duyệt',
            value: summary.pending_review,
            icon: Clock,
            tone: 'warning',
            active: status === 'PENDING_REVIEW',
            onClick: () => {
              setStatus(status === 'PENDING_REVIEW' ? '' : 'PENDING_REVIEW');
              setPage(1);
            },
          },
          {
            key: 'draft',
            label: 'Bản nháp & Cần sửa',
            value: summary.draft + summary.changes_requested,
            subtext:
              summary.changes_requested > 0
                ? `${summary.changes_requested} bài cần chỉnh sửa`
                : 'Đang soạn thảo',
            icon: Edit3,
            tone: 'neutral',
            active: status === 'DRAFT' || status === 'CHANGES_REQUESTED',
            onClick: () => {
              const target = summary.changes_requested > 0 ? 'CHANGES_REQUESTED' : 'DRAFT';
              setStatus(status === target ? '' : target);
              setPage(1);
            },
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
            width: '200px',
          },
          {
            key: 'status',
            value: status,
            onChange: (val) => {
              setStatus(val);
              setPage(1);
            },
            placeholder: '-- Tất cả trạng thái --',
            options: [
              { value: 'DRAFT', label: 'Bản nháp' },
              { value: 'PENDING_REVIEW', label: 'Chờ duyệt' },
              { value: 'CHANGES_REQUESTED', label: 'Cần chỉnh sửa' },
              { value: 'APPROVED', label: 'Đã phê duyệt' },
              { value: 'PUBLISHED', label: 'Đã xuất bản' },
              { value: 'ARCHIVED', label: 'Lưu trữ' },
            ],
            width: '180px',
          },
        ]}
        onClearFilters={handleClearFilters}
      />

      <ArticleTable
        articles={articles}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        pagination={pagination}
        onPageChange={setPage}
        hasPerm={hasPerm}
        onOpenHistory={(art) => {
          setSelectedArticle(art);
          setShowHistoryModal(true);
        }}
        onOpenCompare={(art) => {
          setSelectedArticle(art);
          setShowCompareModal(true);
        }}
        onSubmitForReview={handleRequestSubmitForReview}
        onOpenActionModal={(art, type) => {
          setSelectedArticle(art);
          setActionType(type);
          setShowActionModal(true);
        }}
        onDelete={handleRequestDelete}
      />

      {showActionModal && (
        <ArticleReviewActionModal
          show={showActionModal}
          onHide={() => setShowActionModal(false)}
          article={selectedArticle}
          actionType={actionType}
          onSuccess={(msg) => {
            showSuccess(msg || 'Thao tác thành công');
            setReloadKey((k) => k + 1);
            setShowActionModal(false);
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

      <ConfirmDialog
        show={Boolean(confirmState)}
        title={confirmState?.title || 'Xác nhận'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Xác nhận'}
        variant={confirmState?.variant || 'primary'}
        loading={actionBusy}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => !actionBusy && setConfirmState(null)}
      />
    </div>
  );
}

export default ArticleManagement;
