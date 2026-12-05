import { useState, useEffect, useCallback, useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { Plus, Edit2, Trash2, RefreshCw, Eye, EyeOff, Link as LinkIcon } from 'lucide-react';
import homeApi from '../api/home.api';
import DestinationFormModal from '../components/DestinationFormModal';
import {
  MAX_DESTINATIONS,
  INITIAL_DESTINATION_FORM,
  buildPreviewTargetUrl,
  validateDestinationForm,
  mapDestinationToForm,
} from '../components/destination.utils';
import {
  AdminPageHeader,
  AdminDataTable,
  ActionButtons,
} from '../../../shared/components';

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
  const [formData, setFormData] = useState(INITIAL_DESTINATION_FORM);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listRes, optionsRes] = await Promise.all([
        homeApi.getDestinations(),
        homeApi.getDestinationOptions(),
      ]);
      setItems(Array.isArray(listRes?.data) ? listRes.data : []);
      setCategories(optionsRes?.data?.categories || []);
      setTourDestinations(optionsRes?.data?.destinations || []);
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

  const activeCount = useMemo(
    () => items.filter((item) => item.is_active !== false).length,
    [items]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData({
      ...INITIAL_DESTINATION_FORM,
      sort_order: items.length + 1,
      is_active: activeCount < MAX_DESTINATIONS,
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData(mapDestinationToForm(item));
    setShowModal(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setShowModal(false);
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateDestinationForm(formData);
    if (validationError) {
      alert(validationError);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        category_ref: formData.link_type === 'CATEGORY' ? formData.category_ref : null,
      };
      if (editingItem) {
        await homeApi.updateDestination(editingItem._id, payload);
      } else {
        await homeApi.createDestination(payload);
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
      await homeApi.updateDestination(item._id, { is_active: !item.is_active });
      fetchData();
    } catch (err) {
      alert(err.message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa mục điểm đến này?')) return;
    try {
      await homeApi.deleteDestination(id);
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

      <DestinationFormModal
        show={showModal}
        onHide={handleCloseModal}
        editingItem={editingItem}
        formData={formData}
        setFormData={setFormData}
        categories={categories}
        tourDestinations={tourDestinations}
        submitting={submitting}
        onSubmit={handleSubmit}
      />
    </div>
  );
}

export default DestinationManagement;
