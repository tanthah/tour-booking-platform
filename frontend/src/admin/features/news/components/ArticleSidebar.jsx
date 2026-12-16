import { useEffect, useMemo, useState } from 'react';
import { Card, Form, Button, Badge } from 'react-bootstrap';
import { Image as ImageIcon, MapPin, X } from 'lucide-react';
import articleService from '../api/news.api';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function ArticleSidebar({ formData, setFormData, categories, relatedTours = [] }) {
  const { showError } = useAdminFeedback();
  const [uploadingCover, setUploadingCover] = useState(false);
  const [tourSearch, setTourSearch] = useState('');
  const [tourOptions, setTourOptions] = useState([]);
  const [loadingTours, setLoadingTours] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoadingTours(true);
        const res = await articleService.getToursForSelect(tourSearch.trim());
        if (!active) return;
        const list = res?.data?.tours || res?.data || [];
        setTourOptions(Array.isArray(list) ? list : []);
      } catch {
        if (active) setTourOptions([]);
      } finally {
        if (active) setLoadingTours(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [tourSearch]);

  const tourMetaMap = useMemo(() => {
    const map = new Map();
    [...(Array.isArray(relatedTours) ? relatedTours : []), ...tourOptions].forEach((t) => {
      if (t?._id) map.set(String(t._id), t);
    });
    return map;
  }, [relatedTours, tourOptions]);

  const selectedTourIds = Array.isArray(formData.related_tour_ids)
    ? formData.related_tour_ids.map(String)
    : [];

  const toggleRelatedTour = (tourId) => {
    const targetId = String(tourId);
    setFormData((prev) => {
      const current = Array.isArray(prev.related_tour_ids) ? prev.related_tour_ids.map(String) : [];
      const exists = current.includes(targetId);
      const next = exists ? current.filter((id) => id !== targetId) : [...current, targetId];
      return { ...prev, related_tour_ids: next };
    });
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    try {
      setUploadingCover(true);
      const res = await articleService.uploadImage(file);
      const url = res.data?.url || res.url;
      const public_id = res.data?.public_id || res.public_id || '';
      setFormData((prev) => ({
        ...prev,
        cover_image: {
          ...prev.cover_image,
          url,
          public_id,
          alt: file.name.replace(/\.[^/.]+$/, ''),
        },
      }));
    } catch (err) {
      showError(parseAdminError(err, 'Upload ảnh bìa thất bại').message);
    } finally {
      setUploadingCover(false);
    }
  };

  return (
    <aside className="article-sidebar">
      {/* Cài đặt danh mục & từ khóa */}
      <Card className="mb-3 shadow-sm border-0">
        <Card.Header className="bg-white fw-bold">Cài đặt bài viết</Card.Header>
        <Card.Body>
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              Danh mục <span className="admin-text-danger">*</span>
            </Form.Label>
            <Form.Select
              value={formData.category_id}
              onChange={(e) => setFormData((prev) => ({ ...prev, category_id: e.target.value }))}
            >
              <option value="">-- Chọn danh mục --</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">Tags (Từ khóa)</Form.Label>
            <Form.Control
              type="text"
              placeholder="Cách nhau bởi dấu phẩy, vd: Đà Nẵng, ẩm thực"
              value={formData.tags}
              onChange={(e) => setFormData((prev) => ({ ...prev, tags: e.target.value }))}
            />
          </Form.Group>

          <Form.Check
            type="checkbox"
            id="is_featured"
            label="Đặt làm bài viết nổi bật"
            checked={formData.is_featured}
            onChange={(e) => setFormData((prev) => ({ ...prev, is_featured: e.target.checked }))}
          />
        </Card.Body>
      </Card>

      {/* Tour gợi ý liên quan */}
      <Card className="mb-3 shadow-sm border-0">
        <Card.Header className="bg-white fw-bold d-flex align-items-center justify-content-between">
          <span className="d-inline-flex align-items-center gap-1">
            <MapPin size={15} className="admin-text-primary" />
            Tour gợi ý liên quan
          </span>
          <Badge bg="secondary" pill>
            {selectedTourIds.length}
          </Badge>
        </Card.Header>
        <Card.Body>
          {selectedTourIds.length > 0 && (
            <div className="d-flex flex-wrap gap-1 mb-2">
              {selectedTourIds.map((tid) => {
                const info = tourMetaMap.get(tid);
                return (
                  <span
                    key={tid}
                    className="badge bg-light text-dark border d-inline-flex align-items-center gap-1"
                    style={{ maxWidth: '100%', fontWeight: 500 }}
                  >
                    <span className="text-truncate" style={{ maxWidth: '185px' }}>
                      {info ? `${info.code ? `${info.code} - ` : ''}${info.title}` : tid}
                    </span>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-danger lh-1"
                      aria-label="Bỏ chọn tour"
                      onClick={() => toggleRelatedTour(tid)}
                    >
                      <X size={12} />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <Form.Control
            size="sm"
            type="text"
            placeholder="Tìm tên hoặc mã tour để gắn..."
            value={tourSearch}
            onChange={(e) => setTourSearch(e.target.value)}
            className="mb-2"
          />

          <div
            className="border rounded p-2"
            style={{ maxHeight: '175px', overflowY: 'auto' }}
          >
            {loadingTours ? (
              <div className="small text-muted text-center py-2">Đang tìm tour...</div>
            ) : tourOptions.length === 0 ? (
              <div className="small text-muted text-center py-2">Không tìm thấy tour phù hợp</div>
            ) : (
              tourOptions.map((tour) => {
                const tid = String(tour._id);
                const checked = selectedTourIds.includes(tid);
                return (
                  <Form.Check
                    key={tid}
                    type="checkbox"
                    id={`related-tour-${tid}`}
                    className="small mb-1"
                    checked={checked}
                    onChange={() => toggleRelatedTour(tid)}
                    label={
                      <span className="d-block text-truncate" title={tour.title}>
                        {tour.code ? <strong>{tour.code}</strong> : null}
                        {tour.code ? ' · ' : ''}
                        {tour.title}
                      </span>
                    }
                  />
                );
              })
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Ảnh bìa */}
      <Card className="mb-3 shadow-sm border-0">
        <Card.Header className="bg-white fw-bold">Ảnh bìa bài viết</Card.Header>
        <Card.Body>
          {formData.cover_image?.url ? (
            <div className="text-center mb-2">
              <img
                src={formData.cover_image.url}
                alt={formData.cover_image.alt || 'Ảnh bìa'}
                className="img-fluid rounded border"
                style={{ maxHeight: '180px', width: '100%', objectFit: 'cover' }}
              />
            </div>
          ) : (
            <div className="text-center p-4 border border-dashed rounded bg-light mb-2">
              <ImageIcon size={32} className="text-muted mb-1" />
              <p className="small text-muted mb-0">Chưa có ảnh bìa</p>
            </div>
          )}
          <Form.Control
            type="file"
            accept="image/*"
            disabled={uploadingCover}
            onChange={(e) => handleCoverUpload(e.target.files[0])}
            className="mb-2"
          />
          {uploadingCover && (
            <small className="text-primary d-block mb-2">Đang tải ảnh bìa...</small>
          )}
          <Form.Control
            size="sm"
            type="text"
            placeholder="Ghi chú ảnh bìa..."
            value={formData.cover_image.caption || ''}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                cover_image: { ...prev.cover_image, caption: e.target.value },
              }))
            }
          />
        </Card.Body>
      </Card>

      {/* Nguồn bài viết */}
      <Card className="mb-3 shadow-sm border-0">
        <Card.Header className="bg-white fw-bold">Loại nguồn bài viết</Card.Header>
        <Card.Body>
          <div className="d-flex gap-3 mb-3">
            <Form.Check
              type="radio"
              id="source_original"
              name="source_type"
              label="Tự biên tập"
              checked={formData.content_source_type === 'original'}
              onChange={() =>
                setFormData((prev) => ({ ...prev, content_source_type: 'original' }))
              }
            />
            <Form.Check
              type="radio"
              id="source_curated"
              name="source_type"
              label="Tổng hợp"
              checked={formData.content_source_type === 'curated'}
              onChange={() => setFormData((prev) => ({ ...prev, content_source_type: 'curated' }))}
            />
          </div>

          {formData.content_source_type === 'curated' && (
            <div>
              <small className="text-muted d-block mb-2">Nguồn tham khảo:</small>
              {formData.sources.map((src, i) => (
                <div key={i} className="mb-2 p-2 border rounded bg-light">
                  <Form.Control
                    size="sm"
                    placeholder="Tên nguồn (vd: Báo Tuổi Trẻ)"
                    className="mb-1"
                    value={src.title}
                    onChange={(e) => {
                      const next = [...formData.sources];
                      next[i] = { ...next[i], title: e.target.value };
                      setFormData((prev) => ({ ...prev, sources: next }));
                    }}
                  />
                  <Form.Control
                    size="sm"
                    placeholder="Đường link (URL)"
                    value={src.url}
                    onChange={(e) => {
                      const next = [...formData.sources];
                      next[i] = { ...next[i], url: e.target.value };
                      setFormData((prev) => ({ ...prev, sources: next }));
                    }}
                  />
                </div>
              ))}
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    sources: [...prev.sources, { title: '', url: '', author: '' }],
                  }))
                }
              >
                + Thêm nguồn
              </Button>
            </div>
          )}
        </Card.Body>
      </Card>
    </aside>
  );
}

export default ArticleSidebar;
