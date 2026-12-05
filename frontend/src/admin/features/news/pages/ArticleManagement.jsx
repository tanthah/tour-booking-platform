import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Plus, Inbox, RefreshCw } from 'lucide-react';
import newsApi from '../api/news.api';
import ArticleTable from '../components/ArticleTable';
import ArticleReviewActionModal from '../components/ArticleReviewActionModal';
import ArticleHistoryModal from '../components/ArticleHistoryModal';
import VersionCompare from '../components/VersionCompare';
import { AdminPageHeader, AdminFilterBar } from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';

function ArticleManagement() {
  const { hasPerm } = usePermission();

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await newsApi.getActiveCategories();
      setCategories(res.data || []);
    } catch (err) {
      console.error('Lỗi tải danh mục:', err);
    }
  };

  const fetchArticles = useCallback(async () => {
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
      setArticles(res.data?.articles || []);
      setPagination(res.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err?.message || err.response?.data?.message || 'Không thể tải danh sách bài viết');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, categoryId]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setCategoryId('');
    setPage(1);
  };

  const handleSubmitForReview = async (art) => {
    if (!window.confirm(`Gửi bài viết "${art.title}" sang hàng đợi phê duyệt?`)) return;
    try {
      await newsApi.submitForReview(art._id);
      setSuccess('Đã gửi bài viết sang hàng đợi duyệt');
      fetchArticles();
    } catch (err) {
      alert(err?.message || err.response?.data?.message || 'Gửi duyệt thất bại');
    }
  };

  const handleDelete = async (art) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bài viết "${art.title}"?`)) return;
    try {
      await newsApi.deleteArticle(art._id);
      setSuccess('Xóa bài viết thành công');
      fetchArticles();
    } catch (err) {
      alert(err?.message || err.response?.data?.message || 'Xóa bài viết thất bại');
    }
  };

  return (
    <div className="articles-management-page pb-4">
      <AdminPageHeader
        title="Quản lý Tin tức Du lịch"
        subtitle="Biên tập, phê duyệt và xuất bản các bài viết trên hệ thống"
        actions={
          <>
            <button className="btn btn-secondary" onClick={fetchArticles} title="Làm mới danh sách">
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              <span>Làm mới</span>
            </button>
            {hasPerm('article.review') && (
              <Link to="/admin/articles/review-queue" className="btn btn-secondary" title="Hàng đợi duyệt bài">
                <Inbox size={16} style={{ color: '#d97706' }} />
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

      {error && <Alert variant="danger" dismissible onClose={() => setError('')} className="mb-3">{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')} className="mb-3">{success}</Alert>}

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
        onSubmitForReview={handleSubmitForReview}
        onOpenActionModal={(art, type) => {
          setSelectedArticle(art);
          setActionType(type);
          setShowActionModal(true);
        }}
        onDelete={handleDelete}
      />

      {showActionModal && (
        <ArticleReviewActionModal
          show={showActionModal}
          onHide={() => setShowActionModal(false)}
          article={selectedArticle}
          actionType={actionType}
          onSuccess={(msg) => {
            setSuccess(msg || 'Thao tác thành công');
            fetchArticles();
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
    </div>
  );
}

export default ArticleManagement;
