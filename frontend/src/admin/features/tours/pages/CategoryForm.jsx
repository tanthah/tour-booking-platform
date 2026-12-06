import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  ErrorState,
  GlobalAlert,
  ImageUploader,
  LoadingState,
} from '../../../shared/components';

/**
 * CategoryForm — Form tạo mới / cập nhật Danh mục Tour.
 */
function CategoryForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { showSuccess, showError } = useAdminFeedback();

  const [parentCategories, setParentCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formError, setFormError] = useState('');
  const [nameError, setNameError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    parent_id: '',
    position: 0,
    status: 'ACTIVE',
    image: '',
    image_public_id: '',
    description: '',
  });

  useEffect(() => {
    const fetchParentCategories = async () => {
      try {
        const res = await axiosAdmin.get('/categories/active');
        const allCats = res?.data || [];
        const roots = allCats.filter((cat) => !cat.parent_id && cat._id !== id);
        setParentCategories(roots);
      } catch {
        // Bỏ qua lỗi tải danh sách danh mục cha phụ
      }
    };
    fetchParentCategories();
  }, [id]);

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    const fetchCategory = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const res = await axiosAdmin.get(`/categories/${id}`);
        if (active && res?.success && res.data) {
          const cat = res.data;
          setFormData({
            name: cat.name || '',
            parent_id: cat.parent_id?._id || cat.parent_id || '',
            position: cat.position || 0,
            status: cat.status || 'ACTIVE',
            image: cat.image || '',
            image_public_id: cat.image_public_id || '',
            description: cat.description || '',
          });
        }
      } catch (err) {
        if (active) setLoadError(parseAdminError(err, 'Không thể tải thông tin danh mục'));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchCategory();
    return () => {
      active = false;
    };
  }, [id, isEdit, reloadKey]);

  const handleRetryLoad = () => setReloadKey((k) => k + 1);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'name' && nameError) setNameError('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!formData.name.trim()) {
      setNameError('Vui lòng nhập tên danh mục.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        position: Number(formData.position),
        parent_id: formData.parent_id || null,
      };

      if (isEdit) {
        await axiosAdmin.put(`/categories/${id}`, payload);
        showSuccess('Cập nhật danh mục thành công.');
      } else {
        await axiosAdmin.post('/categories', payload);
        showSuccess('Tạo danh mục thành công.');
      }
      navigate('/admin/categories');
    } catch (err) {
      const msg = getErrorMessage(err, 'Có lỗi xảy ra khi lưu danh mục');
      setFormError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <LoadingState message="Đang tải thông tin danh mục..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card">
        <ErrorState error={loadError} onRetry={handleRetryLoad} />
        <div className="admin-form-back-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/categories')}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại danh sách</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? 'Cập nhật danh mục' : 'Tạo danh mục mới'}
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/categories')}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại danh sách</span>
          </button>
        }
      />

      {formError && (
        <GlobalAlert
          variant="danger"
          message={formError}
          onClose={() => setFormError('')}
        />
      )}

      <div className="card">
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group form-col">
              <label className="form-label" htmlFor="category-name">
                Tên danh mục <span className="admin-required-mark">*</span>
              </label>
              <input
                id="category-name"
                type="text"
                name="name"
                className={`form-control ${nameError ? 'is-invalid' : ''}`.trim()}
                placeholder="Nhập tên danh mục..."
                value={formData.name}
                onChange={handleChange}
                required
              />
              {nameError && (
                <div className="admin-field-error" role="alert">
                  {nameError}
                </div>
              )}
            </div>
            <div className="form-group form-col">
              <label className="form-label" htmlFor="category-parent">
                Danh mục cha (Tour trong nước / Nước ngoài)
              </label>
              <select
                id="category-parent"
                name="parent_id"
                className="form-control"
                value={formData.parent_id}
                onChange={handleChange}
              >
                <option value="">-- Chọn danh mục cha --</option>
                {parentCategories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group form-col">
              <label className="form-label" htmlFor="category-position">
                Vị trí
              </label>
              <input
                id="category-position"
                type="number"
                name="position"
                className="form-control"
                value={formData.position}
                onChange={handleChange}
                min="0"
              />
            </div>
            <div className="form-group form-col">
              <label className="form-label" htmlFor="category-status">
                Trạng thái
              </label>
              <select
                id="category-status"
                name="status"
                className="form-control"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="ACTIVE">Hoạt động</option>
                <option value="INACTIVE">Ngừng hoạt động</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Ảnh đại diện</label>
            <ImageUploader
              folder="categories"
              value={formData.image}
              onChange={(url, publicId) =>
                setFormData((prev) => ({
                  ...prev,
                  image: url,
                  image_public_id: publicId || '',
                }))
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="category-description">
              Mô tả
            </label>
            <textarea
              id="category-description"
              name="description"
              className="form-control"
              rows="3"
              placeholder="Mô tả danh mục..."
              value={formData.description}
              onChange={handleChange}
              maxLength={500}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              <Save size={18} aria-hidden="true" />
              <span>{submitting ? 'Đang xử lý...' : isEdit ? 'Cập nhật' : 'Tạo mới'}</span>
            </button>
          </div>
          <div className="admin-form-back-row">
            <button
              type="button"
              className="btn-link"
              onClick={() => navigate('/admin/categories')}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Quay lại danh sách</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CategoryForm;
