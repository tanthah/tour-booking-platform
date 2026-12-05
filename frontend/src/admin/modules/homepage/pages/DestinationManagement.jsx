import { useState, useEffect, useCallback, useMemo } from 'react';
import { Modal, Form, Button, Row, Col, Badge } from 'react-bootstrap';
import { Plus, Edit2, Trash2, RefreshCw, Eye, EyeOff, Link as LinkIcon } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import {
  AdminPageHeader,
  AdminDataTable,
  ActionButtons,
  ImageUploader,
} from '../../../shared/components';

const API_URL = '/featured-destinations';
const MAX_DESTINATIONS = 10;

const INITIAL_FORM = {
  title: '',
  subtitle: '',
  image_url: '',
  image_public_id: '',
  link_type: 'CATEGORY',
  category_ref: '',
  link_value: '',
  sort_order: 0,
  is_active: true,
};

/**
 * Tạo mô tả URL đích dự kiến khi người dùng click vào thẻ điểm đến trên trang chủ
 */
function buildPreviewTargetUrl(item) {
  if (!item) return '';
  if (item.link_type === 'CATEGORY') {
    const cat = item.category_ref;
    if (!cat || typeof cat !== 'object') return '/tours';
    const code = cat.code?.toUpperCase();
    const parentCode = cat.parent_id?.code?.toUpperCase();

    if (code === 'DOMESTIC') return '/tour-trong-nuoc';
    if (code === 'INTERNATIONAL') return '/tour-nuoc-ngoai';
    if (parentCode === 'DOMESTIC') return `/tour-trong-nuoc/${cat.slug}?category_id=${cat._id}`;
    if (parentCode === 'INTERNATIONAL') return `/tour-nuoc-ngoai/${cat.slug}?category_id=${cat._id}`;
    return `/tours?category_id=${cat._id}`;
  }
  if (item.link_type === 'DESTINATION') {
    return `/tours?search=${encodeURIComponent(item.link_value || '')}`;
  }
  return item.link_value || '/tours';
}

/**
 * DestinationManagement - Quản lý mục Điểm đến nổi bật ngay dưới Banner Trang Chủ
 */
function DestinationManagement() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tourDestinations, setTourDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listRes, optionsRes] = await Promise.all([
        axiosAdmin.get(API_URL),
        axiosAdmin.get(`${API_URL}/options`),
      ]);
      setItems(Array.isArray(listRes.data) ? listRes.data : []);
      setCategories(optionsRes.data?.categories || []);
      setTourDestinations(optionsRes.data?.destinations || []);
    } catch (err) {
      console.error('Lỗi tải danh sách điểm đến trang chủ:', err);
      setError(err.message || 'Không thể tải danh sách điểm đến');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Sắp xếp danh mục theo cây Cha -> Con để dropdown dễ chọn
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

    // Đưa các danh mục con mồ côi (nếu có) vào cuối
    const pushedIds = new Set(result.map((c) => c._id));
    categories.forEach((cat) => {
      if (!pushedIds.has(cat._id)) {
        result.push({ ...cat, isChild: Boolean(cat.parent_id), parentName: cat.parent_id?.name });
      }
    });

    return result;
  }, [categories]);

  const activeCount = useMemo(
    () => items.filter((item) => item.is_active !== false).length,
    [items]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      ...INITIAL_FORM,
      sort_order: items.length + 1,
      is_active: activeCount < MAX_DESTINATIONS,
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      title: item.title || '',
      subtitle: item.subtitle || '',
      image_url: item.image_url || '',
      image_public_id: item.image_public_id || '',
      link_type: item.link_type || 'CATEGORY',
      category_ref: item.category_ref?._id || item.category_ref || '',
      link_value: item.link_value || '',
      sort_order: item.sort_order ?? 0,
      is_active: item.is_active !== false,
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setShowModal(false);
    setEditingItem(null);
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      alert('Vui lòng nhập tên hiển thị cho mục điểm đến.');
      return;
    }
    if (!formData.image_url) {
      alert('Vui lòng tải lên ảnh đại diện cho mục điểm đến.');
      return;
    }
    if (formData.link_type === 'CATEGORY' && !formData.category_ref) {
      alert('Vui lòng chọn Danh mục Tour liên kết.');
      return;
    }
    if (formData.link_type === 'DESTINATION' && !formData.link_value.trim()) {
      alert('Vui lòng chọn hoặc nhập tên điểm đến chính của tour.');
      return;
    }
    if (formData.link_type === 'CUSTOM_URL' && !formData.link_value.trim()) {
      alert('Vui lòng nhập đường dẫn tùy chỉnh.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        category_ref: formData.link_type === 'CATEGORY' ? formData.category_ref : null,
      };
      if (editingItem) {
        await axiosAdmin.put(`${API_URL}/${editingItem._id}`, payload);
      } else {
        await axiosAdmin.post(API_URL, payload);
      }
      setShowModal(false);
      setEditingItem(null);
      fetchData();
    } catch (err) {
      alert(err.message || 'Có lỗi xảy ra khi lưu mục điểm đến');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item) => {
    try {
      await axiosAdmin.put(`${API_URL}/${item._id}`, { is_active: !item.is_active });
      fetchData();
    } catch (err) {
      alert(err.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mục điểm đến này?')) return;
    try {
      await axiosAdmin.delete(`${API_URL}/${id}`);
      fetchData();
    } catch (err) {
      alert(err.message || 'Lỗi khi xóa mục điểm đến');
    }
  };

  const columns = [
    {
      key: 'image',
      title: 'Ảnh',
      width: '90px',
      align: 'center',
      render: (item) => (
        <img
          src={item.image_url}
          alt={item.title}
          style={{ width: '68px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #e2e8f0' }}
        />
      ),
    },
    {
      key: 'title',
      title: 'Tên hiển thị & Mô tả',
      render: (item) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.title}</div>
          {item.subtitle && (
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{item.subtitle}</div>
          )}
        </div>
      ),
    },
    {
      key: 'link',
      title: 'Nguồn lọc & Đường dẫn',
      render: (item) => {
        const badgeLabel =
          item.link_type === 'CATEGORY'
            ? item.category_ref?.parent_id
              ? 'Danh mục con'
              : 'Danh mục cha'
            : item.link_type === 'DESTINATION'
              ? 'Điểm đến Tour'
              : 'URL tùy chỉnh';

        const sourceLabel =
          item.link_type === 'CATEGORY'
            ? item.category_ref?.name || '(Danh mục đã xóa)'
            : item.link_value;

        return (
          <div>
            <div className="d-flex align-items-center gap-2">
              <Badge bg="light" text="dark" className="border">
                {badgeLabel}
              </Badge>
              <span style={{ fontWeight: 600, fontSize: '13px', color: '#334155' }}>{sourceLabel}</span>
            </div>
            <div style={{ fontSize: '11px', color: '#ea580c', marginTop: '4px' }}>
              <LinkIcon size={11} className="me-1" />
              {buildPreviewTargetUrl(item)}
            </div>
          </div>
        );
      },
    },
    {
      key: 'sort_order',
      title: 'Thứ tự',
      width: '80px',
      align: 'center',
      render: (item) => <span style={{ fontWeight: 600 }}>{item.sort_order ?? 0}</span>,
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      width: '115px',
      align: 'center',
      render: (item) => (
        <span className={`status-badge ${item.is_active ? 'status-active' : 'status-inactive'}`}>
          {item.is_active ? 'Đang bật' : 'Đang ẩn'}
        </span>
      ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      width: '140px',
      align: 'center',
      render: (item) => (
        <ActionButtons
          actions={[
            {
              key: 'toggle',
              icon: item.is_active ? EyeOff : Eye,
              title: item.is_active ? 'Ẩn khỏi trang chủ' : 'Hiển thị lên trang chủ',
              onClick: () => handleToggleActive(item),
              variant: 'view',
            },
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa',
              onClick: () => openEditModal(item),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa',
              onClick: () => handleDelete(item._id),
              variant: 'delete',
            },
          ]}
        />
      ),
    },
  ];

  const previewItemForForm = useMemo(() => {
    const selectedCat = categories.find((c) => c._id === formData.category_ref);
    return {
      link_type: formData.link_type,
      link_value: formData.link_value,
      category_ref: selectedCat || null,
    };
  }, [categories, formData.link_type, formData.link_value, formData.category_ref]);

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Điểm đến Trang Chủ"
        subtitle={`Cấu hình các thẻ điểm đến ngay dưới Banner (${activeCount}/${MAX_DESTINATIONS} đang hiển thị — tổng ${items.length} thẻ, thẻ ẩn không tính vào giới hạn)`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={fetchData} title="Làm mới danh sách">
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              <span>Làm mới</span>
            </button>
            <button
              className="btn btn-primary"
              onClick={openCreateModal}
              title="Thêm thẻ điểm đến mới"
            >
              <Plus size={18} />
              <span>Thêm Điểm đến ({activeCount}/{MAX_DESTINATIONS} hiện)</span>
            </button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        data={items}
        loading={loading}
        error={error}
        emptyText="Chưa có mục điểm đến nào."
      />

      {/* Modal Thêm / Sửa Điểm đến */}
      <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '18px', fontWeight: 700 }}>
              {editingItem ? 'Cập nhật Điểm đến Trang Chủ' : 'Thêm Điểm đến Trang Chủ mới'}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Row className="gy-3">
              <Col md={5}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">
                    Ảnh đại diện thẻ <span className="text-danger">*</span>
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
                    Nguồn lọc khi khách hàng bấm vào <span className="text-danger">*</span>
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
                      Chọn Danh mục cha / con <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={formData.category_ref}
                      onChange={(e) => handleCategorySelect(e.target.value)}
                    >
                      <option value="">-- Chọn danh mục Tour --</option>
                      {orderedCategories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.isChild ? `── ${cat.name} (thuộc ${cat.parentName || 'Danh mục cha'})` : `★ ${cat.name} (Danh mục gốc)`}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                )}

                {formData.link_type === 'DESTINATION' && (
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold">
                      Chọn Điểm đến chính từ Tour <span className="text-danger">*</span>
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
                      Đường dẫn chuyển hướng <span className="text-danger">*</span>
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
                    Tên hiển thị trên thẻ <span className="text-danger">*</span>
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

                <div
                  style={{
                    padding: '10px 12px',
                    backgroundColor: '#fff7ed',
                    borderRadius: '8px',
                    border: '1px solid #fed7aa',
                    fontSize: '12px',
                    color: '#9a3412',
                  }}
                >
                  <strong>Đường dẫn khi click:</strong>{' '}
                  <code>{buildPreviewTargetUrl(previewItemForForm)}</code>
                </div>
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="light" onClick={handleCloseModal} disabled={submitting}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : editingItem ? 'Lưu thay đổi' : 'Thêm Điểm đến'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default DestinationManagement;
