import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Card, Form, Button, Row, Col } from 'react-bootstrap';
import {
  ArrowLeft,
  Save,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  GitCompare,
  Trash2,
} from 'lucide-react';
import newsApi, { ARTICLE_STATUS_MAP } from '../api/news.api';
import ArticleEditor from '../components/ArticleEditor';
import ArticleSidebar from '../components/ArticleSidebar';
import ArticleReviewActionModal from '../components/ArticleReviewActionModal';
import ArticleHistoryModal from '../components/ArticleHistoryModal';
import VersionCompare from '../components/VersionCompare';
import {
  AdminPageHeader,
  StatusBadge,
  LoadingState,
  ErrorState,
  GlobalAlert,
  ConfirmDialog,
} from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function ArticleForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const [categories, setCategories] = useState([]);
  const [articleRecord, setArticleRecord] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewActionType, setReviewActionType] = useState('APPROVE');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    category_id: '',
    cover_image: { url: '', public_id: '', alt: '', caption: '' },
    content: [],
    content_source_type: 'original',
    sources: [{ title: '', url: '', author: '' }],
    tags: '',
    related_tour_ids: [],
    is_featured: false,
    status: 'DRAFT',
    review_comment: '',
  });
  const [relatedTourMeta, setRelatedTourMeta] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await newsApi.getActiveCategories();
        if (!active) return;
        const list = res.data || [];
        setCategories(list);
        if (!isEdit && list.length > 0) {
          setFormData((prev) => ({ ...prev, category_id: prev.category_id || list[0]._id }));
        }
      } catch {
        // ignore category load error
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, [isEdit]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    async function loadArticle() {
      try {
        setLoading(true);
        setLoadError('');
        const res = await newsApi.getArticleById(id);
        if (!active) return;
        const art = res.data;
        setArticleRecord(art);

        const activeSource =
          art.status === 'PUBLISHED' && art.draft_version ? art.draft_version : art;
        const rawRelated = Array.isArray(activeSource.related_tour_ids)
          ? activeSource.related_tour_ids
          : Array.isArray(art.related_tour_ids)
            ? art.related_tour_ids
            : [];
        setRelatedTourMeta(rawRelated.filter((item) => item && typeof item === 'object'));
        setFormData({
          title: activeSource.title || art.title || '',
          summary: activeSource.summary ?? art.summary ?? '',
          category_id:
            activeSource.category_id?._id ||
            activeSource.category_id ||
            art.category_id?._id ||
            art.category_id ||
            '',
          cover_image: activeSource.cover_image ||
            art.cover_image || { url: '', public_id: '', alt: '', caption: '' },
          content: Array.isArray(activeSource.content) ? activeSource.content : [],
          content_source_type: activeSource.content_source_type || 'original',
          sources: activeSource.sources?.length
            ? activeSource.sources
            : [{ title: '', url: '', author: '' }],
          tags: Array.isArray(activeSource.tags) ? activeSource.tags.join(', ') : '',
          related_tour_ids: rawRelated
            .map((item) => (typeof item === 'object' && item !== null ? item._id : item))
            .filter(Boolean),
          is_featured: Boolean(activeSource.is_featured),
          status: art.status || 'DRAFT',
          review_comment: activeSource.review_comment || art.review_comment || '',
        });
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setLoadError(parseAdminError(err, 'Không thể tải thông tin bài viết').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadArticle();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const validateBeforeSave = () => {
    if (!formData.title.trim()) {
      setError('Vui lòng nhập tiêu đề bài viết');
      return false;
    }
    if (!formData.category_id) {
      setError('Vui lòng chọn danh mục bài viết');
      return false;
    }
    if (formData.content_source_type === 'curated') {
      const validSources = (formData.sources || []).filter(
        (s) => (s.title && s.title.trim()) || (s.url && s.url.trim()),
      );
      if (validSources.length === 0) {
        setError('Bài viết tổng hợp (curated) bắt buộc phải có ít nhất 1 nguồn tham khảo');
        return false;
      }
    }
    return true;
  };

  const handleSave = async (targetStatus) => {
    setError('');
    if (!validateBeforeSave()) return false;

    try {
      setSaving(true);
      const payload = {
        ...formData,
        status: targetStatus || formData.status,
        tags: formData.tags
          ? formData.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        sources:
          formData.content_source_type === 'curated'
            ? formData.sources.filter((s) => s.title?.trim() || s.url?.trim())
            : [],
      };

      if (isEdit) {
        const updated = await newsApi.updateArticle(id, payload);
        showSuccess(updated?.message || 'Đã lưu các thay đổi bài viết');
        setReloadKey((k) => k + 1);
      } else {
        const created = await newsApi.createArticle(payload);
        showSuccess('Tạo bài viết mới thành công');
        navigate(`/admin/articles/edit/${created.data._id}`);
      }
      return true;
    } catch (err) {
      const msg = parseAdminError(err, 'Lưu bài viết thất bại').message;
      setError(msg);
      showError(msg);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitForReview = async () => {
    setError('');
    if (!formData.cover_image?.url) {
      setError('Ảnh bìa là bắt buộc trước khi gửi duyệt bài');
      return;
    }
    const saved = await handleSave('DRAFT');
    if (!saved) return;

    try {
      setSaving(true);
      await newsApi.submitForReview(id);
      showSuccess('Đã gửi bài viết sang hàng đợi chờ duyệt');
      setReloadKey((k) => k + 1);
    } catch (err) {
      const msg = parseAdminError(err, 'Gửi duyệt thất bại').message;
      setError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDiscardDraft = async () => {
    try {
      setSaving(true);
      await newsApi.discardDraftVersion(id);
      showSuccess('Đã hủy bản chỉnh sửa nháp');
      setShowDiscardConfirm(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      const msg = parseAdminError(err, 'Không thể hủy bản nháp').message;
      setError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading && !articleRecord) {
    return <LoadingState message="Đang tải bài viết..." />;
  }

  if (loadError && !articleRecord) {
    return (
      <div>
        <AdminPageHeader
          title="Chỉnh sửa bài viết"
          actions={
            <Link to="/admin/articles" className="btn btn-secondary">
              <ArrowLeft size={16} /> <span>Quay lại danh sách</span>
            </Link>
          }
        />
        <ErrorState
          title="Không thể tải thông tin bài viết"
          message={loadError}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  const isPublished = formData.status === 'PUBLISHED';
  const draftVersion = isPublished ? articleRecord?.draft_version : null;
  const effectiveStatus = draftVersion ? draftVersion.status : formData.status;

  return (
    <div className="article-form-page pb-5">
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
            <span>{isEdit ? 'Chỉnh sửa bài viết' : 'Soạn bài viết mới'}</span>
            {isEdit && <StatusBadge status={formData.status} statusMap={ARTICLE_STATUS_MAP} />}
            {draftVersion && (
              <StatusBadge status={draftVersion.status} statusMap={ARTICLE_STATUS_MAP} />
            )}
          </span>
        }
        actions={
          <>
            <Link to="/admin/articles" className="btn btn-secondary btn-sm">
              <ArrowLeft size={16} /> <span>Quay lại</span>
            </Link>
            {isEdit && (
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => setShowHistoryModal(true)}
              >
                <Clock size={15} className="me-1" /> Lịch sử
              </Button>
            )}
            {draftVersion && (
              <>
                <Button
                  variant="outline-info"
                  size="sm"
                  onClick={() => setShowCompareModal(true)}
                >
                  <GitCompare size={15} className="me-1" /> So sánh phiên bản
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  disabled={saving}
                  onClick={() => setShowDiscardConfirm(true)}
                >
                  <Trash2 size={15} className="me-1" /> Hủy bản sửa
                </Button>
              </>
            )}
            <Button
              variant="outline-primary"
              size="sm"
              disabled={saving}
              onClick={() => handleSave('DRAFT')}
            >
              <Save size={15} className="me-1" />{' '}
              {isPublished ? 'Lưu bản chỉnh sửa' : 'Lưu bản nháp'}
            </Button>

            {isEdit && ['DRAFT', 'CHANGES_REQUESTED'].includes(effectiveStatus) && (
              <Button
                variant="warning"
                size="sm"
                disabled={saving}
                onClick={handleSubmitForReview}
              >
                <Send size={15} className="me-1" />{' '}
                {draftVersion ? 'Gửi duyệt bản sửa' : 'Gửi duyệt bài'}
              </Button>
            )}

            {isEdit && effectiveStatus === 'PENDING_REVIEW' && hasPerm('article.review') && (
              <>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => {
                    setReviewActionType('REQUEST_CHANGES');
                    setShowReviewModal(true);
                  }}
                >
                  <AlertTriangle size={15} className="me-1" /> Yêu cầu sửa
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  onClick={() => {
                    setReviewActionType('APPROVE');
                    setShowReviewModal(true);
                  }}
                >
                  <CheckCircle size={15} className="me-1" /> Phê duyệt
                </Button>
              </>
            )}

            {isEdit && hasPerm('article.publish') && effectiveStatus === 'APPROVED' && (
              <Button
                variant="primary"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setReviewActionType('PUBLISH');
                  setShowReviewModal(true);
                }}
              >
                <Send size={15} className="me-1" />{' '}
                {draftVersion ? 'Xuất bản bản mới' : 'Xuất bản ngay'}
              </Button>
            )}
          </>
        }
      />

      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      {isPublished && (
        <GlobalAlert
          variant="info"
          title="Chế độ phiên bản an toàn"
          message="Bài viết này đang công khai. Mọi thay đổi bạn lưu sẽ được ghi vào bản chỉnh sửa riêng (draft) — bài công khai bên trang khách vẫn giữ nguyên cho đến khi bản mới được duyệt và xuất bản."
        />
      )}

      {effectiveStatus === 'CHANGES_REQUESTED' && formData.review_comment && (
        <GlobalAlert
          variant="error"
          title="Yêu cầu chỉnh sửa từ ban biên tập"
          message={formData.review_comment}
        />
      )}

      {effectiveStatus === 'PENDING_REVIEW' && (
        <GlobalAlert
          variant="warning"
          message={
            draftVersion
              ? 'Bản chỉnh sửa đang chờ ban biên tập phê duyệt.'
              : 'Bài viết đang nằm trong hàng đợi chờ phê duyệt.'
          }
        />
      )}

      <Row>
        <Col lg={8}>
          <Card className="mb-3 shadow-sm border-0">
            <Card.Body className="p-4">
              <Form.Group className="mb-3">
                <Form.Label className="fw-bold">
                  Tiêu đề bài viết <span className="admin-text-danger">*</span>
                </Form.Label>
                <Form.Control
                  size="lg"
                  type="text"
                  placeholder="Nhập tiêu đề hấp dẫn..."
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="fw-bold">
                  Tóm tắt (Sapo) <span className="admin-text-danger">*</span>
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder="Đoạn mở đầu tóm tắt nội dung bài viết..."
                  value={formData.summary}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                />
              </Form.Group>

              <div className="mb-2">
                <Form.Label className="fw-bold">Nội dung bài viết (Khối nội dung)</Form.Label>
                <ArticleEditor
                  blocks={formData.content}
                  onChange={(blocks) => setFormData({ ...formData, content: blocks })}
                />
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <ArticleSidebar
            formData={formData}
            setFormData={setFormData}
            categories={categories}
            relatedTours={relatedTourMeta}
          />
        </Col>
      </Row>

      <ArticleReviewActionModal
        show={showReviewModal}
        onHide={() => setShowReviewModal(false)}
        article={{ _id: id, title: formData.title, summary: formData.summary }}
        actionType={reviewActionType}
        onSuccess={(msg) => {
          showSuccess(msg || 'Thao tác xét duyệt thành công');
          setReloadKey((k) => k + 1);
        }}
      />

      <ArticleHistoryModal
        show={showHistoryModal}
        onHide={() => setShowHistoryModal(false)}
        article={{ _id: id, title: formData.title }}
      />

      <VersionCompare
        show={showCompareModal}
        onHide={() => setShowCompareModal(false)}
        article={articleRecord}
      />

      <ConfirmDialog
        show={showDiscardConfirm}
        title="Hủy bản chỉnh sửa nháp"
        message="Hủy bỏ bản chỉnh sửa nháp và quay lại nội dung đang công khai?"
        confirmText="Hủy bản sửa"
        variant="danger"
        loading={saving}
        onConfirm={handleConfirmDiscardDraft}
        onCancel={() => !saving && setShowDiscardConfirm(false)}
      />
    </div>
  );
}

export default ArticleForm;
