import { useState, useEffect, useCallback } from 'react';
import { Modal, Form, Button, Row, Col } from 'react-bootstrap';
import { Plus, Edit2, Trash2, RefreshCw, Eye, EyeOff } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import {
  AdminPageHeader,
  AdminDataTable,
  ActionButtons,
  ImageUploader,
} from '../../../shared/components';

const API_URL = '/home-banners';
const MAX_BANNERS = 8;

const INITIAL_FORM = {
  image_url: '',
  image_public_id: '',
  sort_order: 0,
  is_active: true,
};

/**
 * BannerManagement - Quản lý danh sách ảnh Banner trình chiếu trên Trang Chủ
 */
function BannerManagement() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosAdmin.get(API_URL);
      setBanners(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Lỗi tải danh sách ảnh banner:', err);
      setError(err.message || 'Không thể tải danh sách ảnh banner');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const openCreateModal = () => {
    if (banners.length >= MAX_BANNERS) {
      alert(`Hệ thống chỉ cho phép tối đa ${MAX_BANNERS} ảnh banner trang chủ.`);
      return;
    }
    setEditingBanner(null);
    setFormData({ ...INITIAL_FORM, sort_order: banners.length + 1 });
    setShowModal(true);
  };

  const openEditModal = (banner) => {
    setEditingBanner(banner);
    setFormData({
      image_url: banner.image_url || '',
      image_public_id: banner.image_public_id || '',
      sort_order: banner.sort_order ?? 0,
      is_active: banner.is_active !== false,
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setShowModal(false);
    setEditingBanner(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image_url) {
      alert('Vui lòng tải lên ảnh banner.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingBanner) {
        await axiosAdmin.put(`${API_URL}/${editingBanner._id}`, formData);
      } else {
        await axiosAdmin.post(API_URL, formData);
      }
      setShowModal(false);
      setEditingBanner(null);
      fetchBanners();
    } catch (err) {
      alert(err.message || 'Có lỗi xảy ra khi lưu ảnh banner');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await axiosAdmin.put(`${API_URL}/${banner._id}`, {
        is_active: !banner.is_active,
      });
      fetchBanners();
    } catch (err) {
      alert(err.message || 'Không thể cập nhật trạng thái ảnh banner');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa ảnh banner này?')) return;
    try {
      await axiosAdmin.delete(`${API_URL}/${id}`);
      fetchBanners();
    } catch (err) {
      alert(err.message || 'Lỗi khi xóa ảnh banner');
    }
  };

  const columns = [
    {
      key: 'image',
      title: 'Ảnh Banner',
      width: '240px',
      align: 'center',
      render: (item) => (
        <img
          src={item.image_url}
          alt="Banner trang chủ"
          style={{ width: '200px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0' }}
        />
      ),
    },
    {
      key: 'sort_order',
      title: 'Thứ tự hiển thị',
      width: '140px',
      align: 'center',
      render: (item) => <span style={{ fontWeight: 600 }}>{item.sort_order ?? 0}</span>,
    },
    {
      key: 'is_active',
      title: 'Trạng thái',
      width: '140px',
      align: 'center',
      render: (item) => (
        <span className={`status-badge ${item.is_active ? 'status-active' : 'status-inactive'}`}>
          {item.is_active ? 'Đang hiển thị' : 'Đang ẩn'}
        </span>
      ),
    },
    {
      key: 'created_at',
      title: 'Ngày cập nhật',
      render: (item) =>
        item.updated_at || item.created_at
          ? new Date(item.updated_at || item.created_at).toLocaleDateString('vi-VN')
          : '-',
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
              title: item.is_active ? 'Ẩn ảnh banner' : 'Hiển thị ảnh banner',
              onClick: () => handleToggleActive(item),
              variant: 'view',
            },
            {
              key: 'edit',
              icon: Edit2,
              title: 'Chỉnh sửa ảnh banner',
              onClick: () => openEditModal(item),
              variant: 'edit',
            },
            {
              key: 'delete',
              icon: Trash2,
              title: 'Xóa ảnh banner',
              onClick: () => handleDelete(item._id),
              variant: 'delete',
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Ảnh Banner Trang Chủ"
        subtitle={`Tải lên và sắp xếp danh sách ảnh trình chiếu tự động trên trang chủ (${banners.length}/${MAX_BANNERS} ảnh)`}
        actions={
          <>
            <button className="btn btn-secondary" onClick={fetchBanners} title="Làm mới danh sách">
              <RefreshCw size={16} className={loading ? 'spinning' : ''} />
              <span>Làm mới</span>
            </button>
            <button
              className="btn btn-primary"
              onClick={openCreateModal}
              disabled={banners.length >= MAX_BANNERS}
              title={banners.length >= MAX_BANNERS ? `Đã đạt giới hạn tối đa ${MAX_BANNERS} ảnh` : 'Thêm ảnh banner mới'}
            >
              <Plus size={18} />
              <span>Thêm Ảnh ({banners.length}/{MAX_BANNERS})</span>
            </button>
          </>
        }
      />

      <AdminDataTable
        columns={columns}
        data={banners}
        loading={loading}
        error={error}
        emptyText="Chưa có ảnh banner nào. Hãy bấm Thêm Ảnh để tải ảnh trình chiếu lên trang chủ."
      />

      {/* Modal Thêm / Sửa Ảnh Banner */}
      <Modal show={showModal} onHide={handleCloseModal} centered>
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title style={{ fontSize: '18px', fontWeight: 700 }}>
              {editingBanner ? 'Cập nhật Ảnh Banner' : 'Thêm Ảnh Banner mới'}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                Ảnh Banner <span className="text-danger">*</span>
              </Form.Label>
              <ImageUploader
                folder="banners"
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
                Khuyến nghị ảnh ngang chất lượng cao (tỷ lệ 16:9 hoặc 1920x600px).
              </Form.Text>
            </Form.Group>

            <Row className="align-items-center">
              <Col xs={6}>
                <Form.Group className="mb-2">
                  <Form.Label className="fw-semibold">Thứ tự hiển thị</Form.Label>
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
              <Col xs={6} className="pt-3">
                <Form.Check
                  type="switch"
                  id="banner-active-switch"
                  label="Hiển thị trên trang chủ"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, is_active: e.target.checked }))
                  }
                />
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="light" onClick={handleCloseModal} disabled={submitting}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Đang lưu...' : editingBanner ? 'Lưu thay đổi' : 'Thêm Ảnh'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

export default BannerManagement;
