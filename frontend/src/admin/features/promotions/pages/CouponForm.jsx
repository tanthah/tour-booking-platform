import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import promotionsApi from '../api/promotions.api';
import CouponScopeFields from '../components/CouponScopeFields';
import {
  AdminPageHeader,
  LoadingState,
  ErrorState,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function CouponForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { showSuccess, showError } = useAdminFeedback();

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState(() => ({
    code: '',
    description: '',
    discount_percent: 10,
    max_discount_amount: '',
    min_order_amount: '',
    usage_limit: '',
    per_user_limit: 1,
    start_at: new Date().toISOString().slice(0, 16),
    end_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    status: 'ACTIVE',
    user_target: 'ALL',
    applies_to: 'ALL',
    applicable_categories: [],
    applicable_seasons: [],
    is_batch: false,
    prefix: '',
    count: 10,
  }));

  useEffect(() => {
    if (!isEdit) return;
    let active = true;
    async function fetchDetail() {
      try {
        setLoading(true);
        setLoadError(null);
        const res = await promotionsApi.getCouponById(id);
        if (!active) return;
        const c = res?.data || res;
        setFormData({
          code: c.code || '',
          description: c.description || '',
          discount_percent: c.discount_percent || 10,
          max_discount_amount: c.max_discount_amount ?? '',
          min_order_amount: c.min_order_amount ?? '',
          usage_limit: c.usage_limit ?? '',
          per_user_limit: c.per_user_limit || 1,
          start_at: c.start_at ? new Date(c.start_at).toISOString().slice(0, 16) : '',
          end_at: c.end_at ? new Date(c.end_at).toISOString().slice(0, 16) : '',
          status: c.status || 'ACTIVE',
          user_target: c.user_target || 'ALL',
          applies_to: c.applies_to || 'ALL',
          applicable_categories: c.applicable_categories || [],
          applicable_seasons: c.applicable_seasons || [],
          is_batch: false,
          prefix: '',
          count: 10,
        });
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setLoadError(parseAdminError(err, 'Không thể tải thông tin coupon').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      active = false;
    };
  }, [id, isEdit, reloadKey]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (formError) setFormError('');
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'code' ? value.toUpperCase().trim() : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (new Date(formData.end_at) <= new Date(formData.start_at)) {
      setFormError('Thời gian kết thúc phải sau thời gian bắt đầu.');
      return;
    }

    const payload = {
      ...formData,
      discount_percent: Number(formData.discount_percent),
      per_user_limit: Number(formData.per_user_limit) || 1,
      max_discount_amount:
        formData.max_discount_amount === '' ? null : Number(formData.max_discount_amount),
      min_order_amount:
        formData.min_order_amount === '' ? null : Number(formData.min_order_amount),
      usage_limit: formData.usage_limit === '' ? null : Number(formData.usage_limit),
    };

    try {
      setSubmitting(true);
      if (isEdit) {
        await promotionsApi.updateCoupon(id, payload);
        showSuccess('Cập nhật mã giảm giá thành công!');
      } else if (formData.is_batch) {
        const batchRes = await promotionsApi.createBatchCoupons({
          prefix: formData.prefix || 'VOUCHER',
          count: Number(formData.count) || 10,
          ...payload,
        });
        const totalGen = batchRes?.data?.total_generated || formData.count;
        showSuccess(`Phát hành thành công lô ${totalGen} mã giảm giá!`);
      } else {
        await promotionsApi.createCoupon(payload);
        showSuccess('Tạo mã giảm giá mới thành công!');
      }
      navigate('/admin/coupons');
    } catch (err) {
      const msg = parseAdminError(err, 'Đã có lỗi xảy ra khi lưu coupon').message;
      setFormError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState message="Đang tải thông tin mã giảm giá..." />;
  }

  if (loadError) {
    return (
      <div>
        <AdminPageHeader
          title="Chỉnh sửa Coupon"
          actions={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/coupons')}
            >
              <ArrowLeft size={16} /> <span>Quay lại danh sách</span>
            </button>
          }
        />
        <ErrorState
          title="Không thể tải thông tin coupon"
          message={loadError}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={isEdit ? `Sửa Coupon: ${formData.code}` : 'Thêm Coupon Mới'}
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate('/admin/coupons')}
          >
            <ArrowLeft size={16} /> <span>Quay lại danh sách</span>
          </button>
        }
      />

      <div className="card" style={{ maxWidth: '820px', margin: '0 auto' }}>
        {formError && (
          <GlobalAlert variant="error" message={formError} onDismiss={() => setFormError('')} />
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-grid-2" style={{ gap: '16px', marginBottom: '20px' }}>
            {!formData.is_batch && (
              <div>
                <label className="form-label">
                  Mã Coupon <span className="admin-text-danger">*</span>
                </label>
                <input
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleChange}
                  required={!formData.is_batch}
                  disabled={isEdit}
                  placeholder="VD: HE2026, WELCOME10..."
                  className="form-control"
                  style={{ fontWeight: 700, textTransform: 'uppercase' }}
                />
                <small className="admin-field-help">Chữ hoa, số, gạch ngang hoặc dưới</small>
              </div>
            )}

            <div>
              <label className="form-label">
                Phần trăm giảm (%) <span className="admin-text-danger">*</span>
              </label>
              <input
                type="number"
                name="discount_percent"
                min="1"
                max="100"
                value={formData.discount_percent}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">Giảm tối đa (VNĐ)</label>
              <input
                type="number"
                name="max_discount_amount"
                min="0"
                value={formData.max_discount_amount}
                onChange={handleChange}
                placeholder="Để trống = Không giới hạn"
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">Đơn tối thiểu (VNĐ)</label>
              <input
                type="number"
                name="min_order_amount"
                min="0"
                value={formData.min_order_amount}
                onChange={handleChange}
                placeholder="Để trống = Không yêu cầu"
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">Tổng lượt sử dụng tối đa</label>
              <input
                type="number"
                name="usage_limit"
                min="1"
                value={formData.usage_limit}
                onChange={handleChange}
                placeholder="Để trống = Không giới hạn"
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">Giới hạn mỗi khách hàng</label>
              <input
                type="number"
                name="per_user_limit"
                min="1"
                value={formData.per_user_limit}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
                Bắt đầu áp dụng <span className="admin-text-danger">*</span>
              </label>
              <input
                type="datetime-local"
                name="start_at"
                value={formData.start_at}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>

            <div>
              <label className="form-label">
                Hết hạn áp dụng <span className="admin-text-danger">*</span>
              </label>
              <input
                type="datetime-local"
                name="end_at"
                value={formData.end_at}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>
          </div>

          <CouponScopeFields formData={formData} setFormData={setFormData} isEdit={isEdit} />

          <div className="form-group">
            <label className="form-label">Mô tả chương trình ưu đãi</label>
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              placeholder="VD: Ưu đãi chào mừng mùa hè 2026..."
              className="form-control"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Trạng thái</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="form-control"
              style={{ maxWidth: '300px' }}
            >
              <option value="ACTIVE">Kích hoạt (ACTIVE)</option>
              <option value="INACTIVE">Tạm dừng (INACTIVE)</option>
            </select>
          </div>

          <div className="admin-row-gap-md">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Save size={18} />
              <span>
                {submitting
                  ? 'Đang lưu...'
                  : formData.is_batch
                    ? 'Phát Hành Theo Lô'
                    : 'Lưu Coupon'}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/coupons')}
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CouponForm;
