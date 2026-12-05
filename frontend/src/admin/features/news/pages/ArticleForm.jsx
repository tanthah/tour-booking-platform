import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Card, Form, Button, Row, Col, Alert, Spinner } from 'react-bootstrap';
import { ArrowLeft, Save, Send, AlertTriangle, CheckCircle, Clock, GitCompare, Trash2 } from 'lucide-react';
import newsApi, { ARTICLE_STATUS_MAP } from '../api/news.api';
import ArticleEditor from '../components/ArticleEditor';
import ArticleSidebar from '../components/ArticleSidebar';
import ArticleReviewActionModal from '../components/ArticleReviewActionModal';
import ArticleHistoryModal from '../components/ArticleHistoryModal';
import VersionCompare from '../components/VersionCompare';
import { StatusBadge } from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';

function ArticleForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { hasPerm } = usePermission();

  const [categories, setCategories] = useState([]);
  const [articleRecord, setArticleRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewActionType, setReviewActionType] = useState('APPROVE');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    category_id: '',
    cover_image: { url: '', public_id: '', alt: '', caption: '' },
    content: [],
    content_source_type: 'original',
    sources: [{ title: '', url: '', author: '' }],
    tags: '',
    is_featured: false,
    status: 'DRAFT',
    review_comment: '',
  });

  const fetchCategories = useCallback(async () => {
    try {
      const res = await newsApi.getActiveCategories();
      setCategories(res.data || []);
      if (!isEdit && res.data?.length > 0) {
        setFormData((prev) => ({ ...prev, category_id: prev.category_id || res.data[0]._id }));
      }
    } catch (err) {
      console.error('Không thể tải danh mục:', err);
    }
  }, [isEdit]);

  const fetchArticle = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await newsApi.getArticleById(id);
      const art = res.data;
      setArticleRecord(art);

      // Nếu bài đã xuất bản có bản chỉnh sửa draft_version -> nạp draft_version vào trình soạn thảo
      const activeSource = art.status === 'PUBLISHED' && art.draft_version ? art.draft_version : art;
      setFormData({
        title: activeSource.title || art.title || '',
        summary: activeSource.summary ?? art.summary ?? '',
        category_id:
          activeSource.category_id?._id ||
          activeSource.category_id ||
          art.category_id?._id ||
          art.category_id ||
          '',
        cover_image: activeSource.cover_image || art.cover_image || { url: '', public_id: '', alt: '', caption: '' },
        content: Array.isArray(activeSource.content) ? activeSource.content : [],
        content_source_type: activeSource.content_source_type || 'original',
        sources: activeSource.sources?.length ? activeSource.sources : [{ title: '', url: '', author: '' }],
        tags: Array.isArray(activeSource.tags) ? activeSource.tags.join(', ') : '',
        is_featured: Boolean(activeSource.is_featured),
        status: art.status || 'DRAFT',
        review_comment: activeSource.review_comment || art.review_comment || '',
      });
    } catch (err) {
      setError(err?.message || err.response?.data?.message || 'Không thể tải thông tin bài viết');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCategories();
    fetchArticle();
  }, [fetchCategories, fetchArticle]);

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
        (s) => (s.title && s.title.trim()) || (s.url && s.url.trim())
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
        tags: formData.tags ? formData.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        sources:
          formData.content_source_type === 'curated'
            ? formData.sources.filter((s) => s.title?.trim() || s.url?.trim())
            : [],
      };

      if (isEdit) {
        const updated = await newsApi.updateArticle(id, payload);
        setSuccess(updated?.message || 'Đã lưu các thay đổi bài viết');
        await fetchArticle();
      } else {
        const created = await newsApi.createArticle(payload);
        navigate(`/admin/articles/edit/${created.data._id}`);
      }
      return true;
    } catch (err) {
      setError(err?.message || err.response?.data?.message || 'Lưu bài viết thất bại');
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
      setSuccess('Đã gửi bài viết sang hàng đợi chờ duyệt');
      await fetchArticle();
    } catch (err) {
      setError(err?.message || err.response?.data?.message || 'Gửi duyệt thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (!window.confirm('Hủy bỏ bản chỉnh sửa nháp và quay lại nội dung đang công khai?')) return;
    try {
      setSaving(true);
      await newsApi.discardDraftVersion(id);
      setSuccess('Đã hủy bản chỉnh sửa nháp');
      await fetchArticle();
    } catch (err) {
      setError(err?.message || 'Không thể hủy bản nháp');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="mt-2 text-muted">Đang tải bài viết...</p>
      </div>
    );
  }

  const isPublished = formData.status === 'PUBLISHED';
  const draftVersion = isPublished ? articleRecord?.draft_version : null;
  const effectiveStatus = draftVersion ? draftVersion.status : formData.status;

  return (
    <div className="article-form-page pb-5">
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <Link to="/admin/articles" className="btn btn-secondary">
            <ArrowLeft size={16} /> <span>Quay lại danh sách</span>
          </Link>
          <h4 className="mb-0 fw-bold">{isEdit ? 'Chỉnh sửa bài viết' : 'Soạn bài viết mới'}</h4>
          {isEdit && <StatusBadge status={formData.status} statusMap={ARTICLE_STATUS_MAP} />}
          {draftVersion && (
            <StatusBadge status={draftVersion.status} statusMap={ARTICLE_STATUS_MAP} />
          )}
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {isEdit && (
            <Button variant="outline-secondary" size="sm" onClick={() => setShowHistoryModal(true)}>
              <Clock size={16} className="me-1" /> Lịch sử
            </Button>
          )}
          {draftVersion && (
            <>
              <Button variant="outline-info" size="sm" onClick={() => setShowCompareModal(true)}>
                <GitCompare size={16} className="me-1" /> So sánh phiên bản
              </Button>
              <Button variant="outline-danger" size="sm" disabled={saving} onClick={handleDiscardDraft}>
                <Trash2 size={16} className="me-1" /> Hủy bản sửa
              </Button>
            </>
          )}
          <Button variant="outline-primary" size="sm" disabled={saving} onClick={() => handleSave('DRAFT')}>
            <Save size={16} className="me-1" /> {isPublished ? 'Lưu bản chỉnh sửa' : 'Lưu bản nháp'}
          </Button>

          {isEdit && ['DRAFT', 'CHANGES_REQUESTED'].includes(effectiveStatus) && (
            <Button variant="warning" size="sm" disabled={saving} onClick={handleSubmitForReview}>
              <Send size={16} className="me-1" /> {draftVersion ? 'Gửi duyệt bản sửa' : 'Gửi duyệt bài'}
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
                <AlertTriangle size={16} className="me-1" /> Yêu cầu sửa
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={() => {
                  setReviewActionType('APPROVE');
                  setShowReviewModal(true);
                }}
              >
                <CheckCircle size={16} className="me-1" /> Phê duyệt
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
              <Send size={16} className="me-1" /> {draftVersion ? 'Xuất bản bản mới' : 'Xuất bản ngay'}
            </Button>
          )}
        </div>
      </div>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

      {isPublished && (
        <Alert variant="info" className="mb-3 shadow-sm">
          <strong>Chế độ phiên bản an toàn:</strong> Bài viết này đang công khai. Mọi thay đổi bạn lưu sẽ được ghi vào{' '}
          <strong>bản chỉnh sửa riêng (draft)</strong> — bài công khai bên trang khách vẫn giữ nguyên cho đến khi bản mới được duyệt và xuất bản.
        </Alert>
      )}

      {effectiveStatus === 'CHANGES_REQUESTED' && formData.review_comment && (
        <Alert variant="danger" className="d-flex align-items-center gap-2 mb-3 shadow-sm">
          <AlertTriangle size={24} className="flex-shrink-0" />
          <div>
            <strong>Yêu cầu chỉnh sửa từ ban biên tập:</strong> {formData.review_comment}
          </div>
        </Alert>
      )}

      {effectiveStatus === 'PENDING_REVIEW' && (
        <Alert variant="warning" className="d-flex align-items-center gap-2 mb-3 shadow-sm">
          <Clock size={20} className="flex-shrink-0" />
          <div>{draftVersion ? 'Bản chỉnh sửa đang chờ ban biên tập phê duyệt.' : 'Bài viết đang nằm trong hàng đợi chờ phê duyệt.'}</div>
        </Alert>
      )}

      <Row>
        <Col lg={8}>
          <Card className="mb-3 shadow-sm border-0">
            <Card.Body className="p-4">
              <Form.Group className="mb-3">
                <Form.Label className="fw-bold">
                  Tiêu đề bài viết <span className="text-danger">*</span>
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
                  Tóm tắt (Sapo) <span className="text-danger">*</span>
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
          <ArticleSidebar formData={formData} setFormData={setFormData} categories={categories} />
        </Col>
      </Row>

      <ArticleReviewActionModal
        show={showReviewModal}
        onHide={() => setShowReviewModal(false)}
        article={{ _id: id, title: formData.title, summary: formData.summary }}
        actionType={reviewActionType}
        onSuccess={(msg) => {
          setSuccess(msg);
          fetchArticle();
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
    </div>
  );
}

export default ArticleForm;
