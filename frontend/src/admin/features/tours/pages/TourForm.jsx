import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import useTourForm from '../hooks/useTourForm';
import {
  AdminPageHeader,
  ErrorState,
  GlobalAlert,
  ImageUploader,
  LoadingState,
} from '../../../shared/components';
import ItineraryEditor from '../components/ItineraryEditor';
import TourDeparturesPanel from '../../departures/components/TourDeparturesPanel';

/**
 * TourForm — Form tạo mới / cập nhật Tour (gồm tab Đợt khởi hành khi chỉnh sửa).
 */
function TourForm() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const tabFromQuery = searchParams.get('tab');
  const autoAdd = searchParams.get('autoAdd') === 'true';

  const {
    formData,
    loading,
    loadError,
    retryLoad,
    formError,
    clearFormError,
    fieldErrors,
    submitting,
    isEdit,
    handleChange,
    setField,
    setFields,
    handleSubmit,
    navigate,
    tourId,
  } = useTourForm(id);

  const [categories, setCategories] = useState([]);
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axiosAdmin.get('/categories/active');
        setCategories(res?.data || []);
      } catch {
        // Bỏ qua lỗi tải bộ lọc danh mục phụ
      }
    };
    fetchCategories();
  }, []);

  const domesticRoot = categories.find(
    (c) => !c.parent_id && (c.code === 'DOMESTIC' || c.slug === 'tour-trong-nuoc')
  );
  const intlRoot = categories.find(
    (c) => !c.parent_id && (c.code === 'INTERNATIONAL' || c.slug === 'tour-nuoc-ngoai')
  );

  const domesticSubs = categories.filter((c) => {
    const parentId = c.parent_id?._id || c.parent_id;
    return parentId && domesticRoot && String(parentId) === String(domesticRoot._id);
  });

  const intlSubs = categories.filter((c) => {
    const parentId = c.parent_id?._id || c.parent_id;
    return parentId && intlRoot && String(parentId) === String(intlRoot._id);
  });

  const otherCats = categories.filter((c) => {
    const isRoot = !c.parent_id;
    const parentId = c.parent_id?._id || c.parent_id;
    const isDomesticSub = domesticRoot && String(parentId) === String(domesticRoot._id);
    const isIntlSub = intlRoot && String(parentId) === String(intlRoot._id);
    return !isRoot && !isDomesticSub && !isIntlSub;
  });

  const [userTab, setUserTab] = useState(null);
  const activeTab = userTab || (tabFromQuery === 'departures' && isEdit ? 'departures' : 'info');

  if (loading) {
    return (
      <div className="card">
        <LoadingState message="Đang tải thông tin Tour..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="card">
        <ErrorState error={loadError} onRetry={retryLoad} />
        <div className="admin-form-back-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/tours')}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại danh sách</span>
          </button>
        </div>
      </div>
    );
  }

  const origPrice = Number(formData.original_price) || 0;
  const discPercent = Number(formData.discount_percent) || 0;
  const estimatedAdultPrice = Math.round((origPrice * (100 - discPercent)) / 100);
  const hasCustomChildPrice =
    formData.price_child !== '' &&
    formData.price_child !== null &&
    formData.price_child !== undefined;
  const hasCustomBabyPrice =
    formData.price_baby !== '' &&
    formData.price_baby !== null &&
    formData.price_baby !== undefined;
  const estimatedChildPrice = hasCustomChildPrice
    ? Number(formData.price_child)
    : Math.round(estimatedAdultPrice * 0.6);
  const estimatedBabyPrice = hasCustomBabyPrice
    ? Number(formData.price_baby)
    : Math.round(estimatedAdultPrice * 0.2);

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? 'Cập nhật Tour' : 'Tạo Tour mới'}
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/tours')}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại danh sách</span>
          </button>
        }
      />

      {isEdit && (
        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'info'}
            className={`admin-tab-btn ${activeTab === 'info' ? 'is-active' : ''}`.trim()}
            onClick={() => setUserTab('info')}
          >
            Thông tin chung
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'departures'}
            className={`admin-tab-btn ${activeTab === 'departures' ? 'is-active' : ''}`.trim()}
            onClick={() => setUserTab('departures')}
          >
            Đợt khởi hành
          </button>
        </div>
      )}

      {activeTab === 'info' && (
        <div className="card">
          {formError && (
            <GlobalAlert variant="danger" message={formError} onClose={clearFormError} />
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-title">
                  Tên tour <span className="admin-required-mark">*</span>
                </label>
                <input
                  id="tour-title"
                  type="text"
                  name="title"
                  className={`form-control ${fieldErrors.title ? 'is-invalid' : ''}`.trim()}
                  placeholder="Nhập tên tour..."
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.title && (
                  <div className="admin-field-error">{fieldErrors.title}</div>
                )}
              </div>

              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-category">
                  Danh mục <span className="admin-required-mark">*</span>
                </label>
                <select
                  id="tour-category"
                  name="category_id"
                  className={`form-control ${fieldErrors.category_id ? 'is-invalid' : ''}`.trim()}
                  value={formData.category_id || ''}
                  onChange={handleChange}
                  required
                >
                  <option value="">-- Chọn danh mục tour --</option>
                  {domesticSubs.length > 0 && (
                    <optgroup label="Tour trong nước">
                      {domesticSubs.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {intlSubs.length > 0 && (
                    <optgroup label="Tour nước ngoài">
                      {intlSubs.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {otherCats.length > 0 && (
                    <optgroup label="Danh mục khác">
                      {otherCats.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {domesticSubs.length === 0 && domesticRoot && (
                    <option value={domesticRoot._id}>{domesticRoot.name}</option>
                  )}
                  {intlSubs.length === 0 && intlRoot && (
                    <option value={intlRoot._id}>{intlRoot.name}</option>
                  )}
                </select>
                {fieldErrors.category_id && (
                  <div className="admin-field-error">{fieldErrors.category_id}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-code">
                  Mã tour <span className="admin-required-mark">*</span>
                </label>
                <input
                  id="tour-code"
                  type="text"
                  name="code"
                  className={`form-control ${fieldErrors.code ? 'is-invalid' : ''}`.trim()}
                  placeholder="VD: DN01"
                  value={formData.code}
                  onChange={handleChange}
                  required
                  disabled={isEdit}
                />
                {fieldErrors.code && (
                  <div className="admin-field-error">{fieldErrors.code}</div>
                )}
              </div>
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-status">
                  Trạng thái
                </label>
                <select
                  id="tour-status"
                  name="status"
                  className="form-control"
                  value={formData.status}
                  onChange={handleChange}
                >
                  <option value="ACTIVE">Hoạt động (ACTIVE)</option>
                  <option value="INACTIVE">Ngừng hoạt động (INACTIVE)</option>
                  <option value="DRAFT">Bản nháp (DRAFT)</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-destination">
                  Điểm đến <span className="admin-required-mark">*</span>
                </label>
                <input
                  id="tour-destination"
                  type="text"
                  name="destination_location"
                  className={`form-control ${fieldErrors.destination_location ? 'is-invalid' : ''}`.trim()}
                  placeholder="Nhập điểm đến chính..."
                  value={formData.destination_location}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.destination_location && (
                  <div className="admin-field-error">{fieldErrors.destination_location}</div>
                )}
              </div>
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-duration">
                  Thời lượng <span className="admin-required-mark">*</span>
                </label>
                <input
                  id="tour-duration"
                  type="text"
                  name="duration"
                  className={`form-control ${fieldErrors.duration ? 'is-invalid' : ''}`.trim()}
                  placeholder="VD: 3 Ngày 2 Đêm"
                  value={formData.duration}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.duration && (
                  <div className="admin-field-error">{fieldErrors.duration}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-original-price">
                  Giá gốc (VNĐ)
                </label>
                <input
                  id="tour-original-price"
                  type="number"
                  name="original_price"
                  className="form-control"
                  value={formData.original_price}
                  onChange={handleChange}
                  min="0"
                  required
                />
              </div>
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-discount">
                  Phần trăm giảm (%)
                </label>
                <input
                  id="tour-discount"
                  type="number"
                  name="discount_percent"
                  className="form-control"
                  value={formData.discount_percent}
                  onChange={handleChange}
                  min="0"
                  max="100"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-price-child">
                  Giá trẻ em (VNĐ)
                </label>
                <input
                  id="tour-price-child"
                  type="number"
                  name="price_child"
                  className={`form-control ${fieldErrors.price_child ? 'is-invalid' : ''}`.trim()}
                  placeholder="Để trống = 60% giá bán"
                  value={formData.price_child}
                  onChange={handleChange}
                  min="0"
                />
                {fieldErrors.price_child && (
                  <div className="admin-field-error">{fieldErrors.price_child}</div>
                )}
                <small className="admin-field-help">
                  Để trống hệ thống tự tính bằng 60% giá bán người lớn (nhập 0 nếu miễn phí).
                </small>
              </div>
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-price-baby">
                  Giá em bé (VNĐ)
                </label>
                <input
                  id="tour-price-baby"
                  type="number"
                  name="price_baby"
                  className={`form-control ${fieldErrors.price_baby ? 'is-invalid' : ''}`.trim()}
                  placeholder="Để trống = 20% giá bán"
                  value={formData.price_baby}
                  onChange={handleChange}
                  min="0"
                />
                {fieldErrors.price_baby && (
                  <div className="admin-field-error">{fieldErrors.price_baby}</div>
                )}
                <small className="admin-field-help">
                  Để trống hệ thống tự tính bằng 20% giá bán người lớn (nhập 0 nếu miễn phí).
                </small>
              </div>
            </div>

            {(origPrice > 0 || hasCustomChildPrice || hasCustomBabyPrice) && (
              <div className="admin-estimate-box">
                <div className="admin-cell-strong">Bảng giá bán ước tính</div>
                <div className="admin-estimate-grid">
                  <div>
                    <span className="admin-text-muted">Người lớn: </span>
                    <strong className="text-success">
                      {estimatedAdultPrice.toLocaleString('vi-VN')} VNĐ
                    </strong>
                  </div>
                  <div>
                    <span className="admin-text-muted">Trẻ em: </span>
                    <strong className="admin-cell-strong">
                      {estimatedChildPrice.toLocaleString('vi-VN')} VNĐ
                    </strong>{' '}
                    <span className="admin-cell-sub">
                      ({hasCustomChildPrice ? 'tự nhập' : '60% giá bán'})
                    </span>
                  </div>
                  <div>
                    <span className="admin-text-muted">Em bé: </span>
                    <strong className="admin-cell-strong">
                      {estimatedBabyPrice.toLocaleString('vi-VN')} VNĐ
                    </strong>{' '}
                    <span className="admin-cell-sub">
                      ({hasCustomBabyPrice ? 'tự nhập' : '20% giá bán'})
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                Ảnh đại diện <span className="admin-required-mark">*</span>
              </label>
              <ImageUploader
                folder="tours"
                value={formData.main_image}
                onChange={(url, publicId) =>
                  setFields({ main_image: url, main_image_public_id: publicId || '' })
                }
              />
              {fieldErrors.main_image && (
                <div className="admin-field-error">{fieldErrors.main_image}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                Thư viện ảnh (Gallery - chọn cùng lúc tối đa 5 ảnh)
              </label>
              <ImageUploader
                folder="tours"
                multiple={true}
                maxBatch={5}
                images={formData.gallery || []}
                publicIds={formData.gallery_public_ids || []}
                onImagesChange={(urls, publicIds) =>
                  setFields({ gallery: urls, gallery_public_ids: publicIds })
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tour-highlights">
                Điểm nổi bật của tour (mỗi dòng 1 điểm nhấn)
              </label>
              <textarea
                id="tour-highlights"
                name="highlights"
                className="form-control"
                rows="4"
                placeholder="Khám phá các danh thắng nổi tiếng tại điểm đến&#10;Thưởng thức đặc sản vùng miền phong phú&#10;Khách sạn tiêu chuẩn tiện nghi trung tâm"
                value={
                  Array.isArray(formData.highlights)
                    ? formData.highlights.join('\n')
                    : formData.highlights || ''
                }
                onChange={(e) => setField('highlights', e.target.value)}
              />
              <small className="admin-field-help">
                Mỗi dòng sẽ hiển thị thành một gạch đầu dòng trong mục Điểm nổi bật ở trang chi tiết
                tour.
              </small>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tour-content">
                Nội dung chi tiết (Mô tả)
              </label>
              <textarea
                id="tour-content"
                name="content_html"
                className="form-control"
                rows="6"
                placeholder="Nhập nội dung chi tiết..."
                value={formData.content_html}
                onChange={handleChange}
              />
            </div>

            <div className="form-row">
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-services-inc">
                  Dịch vụ bao gồm (mỗi dòng 1 dịch vụ)
                </label>
                <textarea
                  id="tour-services-inc"
                  name="services_included"
                  className="form-control"
                  rows="4"
                  placeholder="Vé máy bay khứ hồi&#10;Khách sạn 4 sao&#10;Các bữa ăn theo lịch trình"
                  value={
                    Array.isArray(formData.services_included)
                      ? formData.services_included.join('\n')
                      : formData.services_included || ''
                  }
                  onChange={(e) => setField('services_included', e.target.value)}
                />
              </div>
              <div className="form-group form-col">
                <label className="form-label" htmlFor="tour-services-exc">
                  Dịch vụ không bao gồm (mỗi dòng 1 dịch vụ)
                </label>
                <textarea
                  id="tour-services-exc"
                  name="services_excluded"
                  className="form-control"
                  rows="4"
                  placeholder="Chi phí cá nhân&#10;Tiền tip hướng dẫn viên&#10;VAT"
                  value={
                    Array.isArray(formData.services_excluded)
                      ? formData.services_excluded.join('\n')
                      : formData.services_excluded || ''
                  }
                  onChange={(e) => setField('services_excluded', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tour-conditions">
                Điều kiện đặc biệt (hộ chiếu, visa, lưu ý khác)
              </label>
              <textarea
                id="tour-conditions"
                name="special_conditions"
                className="form-control"
                rows="3"
                placeholder="Hộ chiếu còn hạn trên 6 tháng..."
                value={formData.special_conditions || ''}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tour-notes">
                Lưu ý cho khách hàng
              </label>
              <textarea
                id="tour-notes"
                name="notes"
                className="form-control"
                rows="3"
                placeholder="Nhập các lưu ý về trang phục, chuẩn bị cá nhân, thời tiết..."
                value={formData.notes || ''}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Lịch trình tour</label>
              <ItineraryEditor
                items={formData.itinerary}
                onChange={(items) => setField('itinerary', items)}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                <Save size={18} aria-hidden="true" />
                <span>{submitting ? 'Đang xử lý...' : isEdit ? 'Cập nhật Tour' : 'Tạo Tour'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'departures' && isEdit && (
        <TourDeparturesPanel productId={tourId} autoOpenAdd={autoAdd} />
      )}
    </div>
  );
}

export default TourForm;
