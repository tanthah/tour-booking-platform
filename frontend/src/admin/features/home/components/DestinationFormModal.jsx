import { useMemo } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import { AdminModal, GlobalAlert, ImageUploader } from '../../../shared/components';
import { buildPreviewTargetUrl } from './destination.utils';

/**
 * DestinationFormModal — Modal thêm / chỉnh sửa thẻ điểm đến nổi bật trên Trang Chủ.
 */
function DestinationFormModal({
  show,
  onHide,
  editingItem,
  formData,
  setFormData,
  categories,
  tourDestinations,
  submitting,
  error = '',
  onClearError,
  onSubmit,
}) {
  const orderedCategories = useMemo(() => {
    const roots = categories.filter((c) => !c.parent_id);
    const children = categories.filter((c) => Boolean(c.parent_id));
    const result = [];

    roots.forEach((root) => {
      result.push({ ...root, isChild: false });
      children
        .filter((child) => (child.parent_id?._id || child.parent_id) === root._id)
        .forEach((child) => result.push({ ...child, isChild: true, parentName: root.name }));
    });

    const pushedIds = new Set(result.map((c) => c._id));
    categories.forEach((cat) => {
      if (!pushedIds.has(cat._id)) {
        result.push({ ...cat, isChild: Boolean(cat.parent_id), parentName: cat.parent_id?.name });
      }
    });

    return result;
  }, [categories]);

  const previewItemForForm = useMemo(() => {
    const selectedCat = categories.find((c) => c._id === formData.category_ref);
    return {
      link_type: formData.link_type,
      link_value: formData.link_value,
      category_ref: selectedCat || null,
    };
  }, [categories, formData.link_type, formData.link_value, formData.category_ref]);

  const handleCategorySelect = (catId) => {
    const selected = categories.find((c) => c._id === catId);
    setFormData((prev) => ({
      ...prev,
      category_ref: catId,
      link_value: catId,
      title: !prev.title && selected ? selected.name : prev.title,
    }));
  };

  const handleDestinationSelect = (destName) => {
    setFormData((prev) => ({
      ...prev,
      link_value: destName,
      title: !prev.title && destName ? destName : prev.title,
    }));
  };

  return (
    <AdminModal
      show={show}
      onClose={onHide}
      title={editingItem ? 'Cập nhật Điểm đến Trang Chủ' : 'Thêm Điểm đến Trang Chủ mới'}
      size="lg"
      loading={submitting}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onHide}
            disabled={submitting}
          >
            Hủy
          </button>
          <button
            type="submit"
            form="destination-modal-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm Điểm đến'}
          </button>
        </>
      }
    >
      <Form id="destination-modal-form" onSubmit={onSubmit}>
        {error && <GlobalAlert variant="danger" message={error} onClose={onClearError} />}

        <Row className="gy-3">
          <Col md={5}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                Ảnh đại diện thẻ <span className="admin-required-mark">*</span>
              </Form.Label>
              <ImageUploader
                folder="destinations"
                value={formData.image_url}
                onChange={(url, publicId) =>
                  setFormData((prev) => ({
                    ...prev,
                    image_url: url,
                    image_public_id: publicId || '',
                  }))
                }
              />
              <Form.Text className="text-muted">
                Ảnh phong cảnh đặc trưng cho vùng/điểm đến (tỷ lệ ngang 16:10 hoặc 4:3).
              </Form.Text>
            </Form.Group>

            <Row>
              <Col xs={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Thứ tự</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    value={formData.sort_order}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, sort_order: Number(e.target.value) || 0 }))
                    }
                  />
                </Form.Group>
              </Col>
              <Col xs={6} className="d-flex align-items-center pt-3">
                <Form.Check
                  type="switch"
                  id="dest-active-switch"
                  label="Hiển thị"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                />
              </Col>
            </Row>
          </Col>

          <Col md={7}>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                Nguồn lọc khi khách hàng bấm vào <span className="admin-required-mark">*</span>
              </Form.Label>
              <Form.Select
                value={formData.link_type}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    link_type: e.target.value,
                    category_ref: '',
                    link_value: '',
                  }))
                }
              >
                <option value="CATEGORY">Danh mục Tour (Danh mục cha hoặc con)</option>
                <option value="DESTINATION">Điểm đến chính của Tour (Nhật Bản, Hạ Long...)</option>
                <option value="CUSTOM_URL">Đường dẫn tùy chỉnh</option>
              </Form.Select>
            </Form.Group>

            {formData.link_type === 'CATEGORY' && (
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Chọn Danh mục cha / con <span className="admin-required-mark">*</span>
                </Form.Label>
                <Form.Select
                  value={formData.category_ref}
                  onChange={(e) => handleCategorySelect(e.target.value)}
                >
                  <option value="">-- Chọn danh mục Tour --</option>
                  {orderedCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.isChild
                        ? `-- ${cat.name} (thuộc ${cat.parentName || 'Danh mục cha'})`
                        : `[Danh mục gốc] ${cat.name}`}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            )}

            {formData.link_type === 'DESTINATION' && (
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Chọn Điểm đến chính từ Tour <span className="admin-required-mark">*</span>
                </Form.Label>
                <Form.Select
                  value={
                    tourDestinations.some((d) => d.name === formData.link_value)
                      ? formData.link_value
                      : ''
                  }
                  onChange={(e) => handleDestinationSelect(e.target.value)}
                  className="mb-2"
                >
                  <option value="">-- Chọn từ điểm đến chính của Tour --</option>
                  {tourDestinations.map((dest) => (
                    <option key={dest.name} value={dest.name}>
                      {dest.name} ({dest.count} tour)
                    </option>
                  ))}
                </Form.Select>
                <Form.Control
                  type="text"
                  placeholder="Hoặc nhập tên điểm đến để lọc (VD: Nhật Bản)"
                  value={formData.link_value}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, link_value: e.target.value }))
                  }
                />
              </Form.Group>
            )}

            {formData.link_type === 'CUSTOM_URL' && (
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Đường dẫn chuyển hướng <span className="admin-required-mark">*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="VD: /uu-dai hoặc /tour-trong-nuoc"
                  value={formData.link_value}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, link_value: e.target.value }))
                  }
                />
              </Form.Group>
            )}

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                Tên hiển thị trên thẻ <span className="admin-required-mark">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                placeholder="VD: Trong nước, Châu Á, Châu Âu, Nhật Bản..."
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Mô tả ngắn (tùy chọn)</Form.Label>
              <Form.Control
                type="text"
                placeholder="VD: Khám phá Việt Nam, Văn hóa đa dạng..."
                value={formData.subtitle}
                onChange={(e) => setFormData((prev) => ({ ...prev, subtitle: e.target.value }))}
              />
            </Form.Group>

            <div className="admin-info-box">
              <strong>Đường dẫn khi click:</strong>{' '}
              <code>{buildPreviewTargetUrl(previewItemForForm)}</code>
            </div>
          </Col>
        </Row>
      </Form>
    </AdminModal>
  );
}

export default DestinationFormModal;
