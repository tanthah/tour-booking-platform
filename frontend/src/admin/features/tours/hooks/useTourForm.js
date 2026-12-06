import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosAdmin from '../../../shared/lib/api-client';
import { parseAdminError } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';

/**
 * Custom Hook quản lý state và logic của form Tour.
 * Sử dụng formError / fieldErrors / useAdminFeedback thống nhất.
 */
const useTourForm = (tourId) => {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();
  const isEdit = Boolean(tourId);

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    code: '',
    category_id: '',
    status: 'ACTIVE',
    destination_location: '',
    duration: '',
    original_price: 0,
    discount_percent: 0,
    price_child: '',
    price_baby: '',
    main_image: '',
    main_image_public_id: '',
    gallery: [],
    gallery_public_ids: [],
    content_html: '',
    itinerary: [],
    highlights: [],
    notes: '',
    services_included: [],
    services_excluded: [],
    special_conditions: '',
    is_hot: false,
    is_flash_sale: false,
  });

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;
    const fetchTour = async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const res = await axiosAdmin.get(`/tours/${tourId}`);
        if (active && res?.success && res.data) {
          const t = res.data;
          setFormData({
            title: t.title || '',
            code: t.code || '',
            category_id: t.category_id?._id || t.category_id || '',
            status: t.status || 'DRAFT',
            destination_location: t.destination_location || '',
            duration: t.duration || '',
            original_price: t.original_price ?? 0,
            discount_percent: t.discount_percent ?? 0,
            price_child:
              t.price_child !== null && t.price_child !== undefined ? t.price_child : '',
            price_baby: t.price_baby !== null && t.price_baby !== undefined ? t.price_baby : '',
            main_image: t.main_image || '',
            main_image_public_id: t.main_image_public_id || '',
            gallery: t.gallery || [],
            gallery_public_ids: t.gallery_public_ids || [],
            content_html: t.content_html || '',
            itinerary: t.itinerary || [],
            highlights: t.highlights || [],
            notes: t.notes || '',
            services_included: t.services_included || [],
            services_excluded: t.services_excluded || [],
            special_conditions: t.special_conditions || '',
            is_hot: t.is_hot || false,
            is_flash_sale: t.is_flash_sale || false,
          });
        }
      } catch (err) {
        if (active) setLoadError(parseAdminError(err, 'Không thể tải thông tin Tour'));
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchTour();
    return () => {
      active = false;
    };
  }, [tourId, isEdit, reloadKey]);

  const retryLoad = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === 'checkbox'
          ? checked
          : type === 'number'
            ? value === ''
              ? ''
              : Number(value)
            : value,
    }));
  }, []);

  const setField = useCallback((name, value) => {
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
    setFormData((prev) => ({ ...prev, [name]: value }));
  }, []);

  const setFields = useCallback((fields) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      let changed = false;
      Object.keys(fields).forEach((k) => {
        if (next[k]) {
          delete next[k];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    setFormData((prev) => ({ ...prev, ...fields }));
  }, []);

  const clearFormError = useCallback(() => setFormError(''), []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setFormError('');

      const nextErrors = {};
      if (!formData.title.trim()) nextErrors.title = 'Vui lòng nhập tên Tour.';
      if (!isEdit && !formData.code.trim()) nextErrors.code = 'Vui lòng nhập mã Tour.';
      if (!formData.category_id) nextErrors.category_id = 'Vui lòng chọn danh mục cho Tour.';
      if (!formData.destination_location.trim()) {
        nextErrors.destination_location = 'Vui lòng nhập điểm đến chính của Tour.';
      }
      if (!formData.duration.trim()) {
        nextErrors.duration = 'Vui lòng nhập thời lượng Tour (VD: 3 Ngày 2 Đêm).';
      }
      if (!formData.main_image.trim()) {
        nextErrors.main_image = 'Vui lòng tải lên ảnh đại diện cho Tour.';
      }

      const hasCustomChildPrice =
        formData.price_child !== '' &&
        formData.price_child !== null &&
        formData.price_child !== undefined;
      const hasCustomBabyPrice =
        formData.price_baby !== '' &&
        formData.price_baby !== null &&
        formData.price_baby !== undefined;

      if (hasCustomChildPrice && Number(formData.price_child) < 0) {
        nextErrors.price_child = 'Giá trẻ em phải >= 0.';
      }
      if (hasCustomBabyPrice && Number(formData.price_baby) < 0) {
        nextErrors.price_baby = 'Giá em bé phải >= 0.';
      }

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        const firstMsg = Object.values(nextErrors)[0];
        setFormError(firstMsg);
        return;
      }

      setFieldErrors({});

      try {
        setSubmitting(true);
        const servicesInc = Array.isArray(formData.services_included)
          ? formData.services_included
          : (formData.services_included || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean);
        const servicesExc = Array.isArray(formData.services_excluded)
          ? formData.services_excluded
          : (formData.services_excluded || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean);
        const highlightsArr = Array.isArray(formData.highlights)
          ? formData.highlights
          : (formData.highlights || '')
              .split('\n')
              .map((s) => s.trim())
              .filter(Boolean);

        const payload = {
          ...formData,
          original_price: Number(formData.original_price) || 0,
          discount_percent: Number(formData.discount_percent) || 0,
          price_child: hasCustomChildPrice ? Number(formData.price_child) : null,
          price_baby: hasCustomBabyPrice ? Number(formData.price_baby) : null,
          highlights: highlightsArr,
          notes: (formData.notes || '').trim(),
          services_included: servicesInc,
          services_excluded: servicesExc,
          special_conditions: (formData.special_conditions || '').trim(),
        };

        if (isEdit) {
          delete payload.code;
          await axiosAdmin.patch(`/tours/${tourId}`, payload);
          showSuccess('Cập nhật Tour thành công.');
        } else {
          const res = await axiosAdmin.post('/tours', payload);
          const newTourId = res?.data?._id;
          showSuccess(
            'Tạo Tour thành công! Tiếp tục thêm các đợt khởi hành cho chuyến đi này.'
          );
          if (newTourId) {
            navigate(`/admin/tours/edit/${newTourId}?tab=departures&autoAdd=true`);
          } else {
            navigate('/admin/tours');
          }
        }
      } catch (err) {
        const parsed = parseAdminError(err, 'Có lỗi xảy ra khi lưu Tour');
        if (Object.keys(parsed.fieldErrors).length > 0) {
          setFieldErrors(parsed.fieldErrors);
        }
        const detailMsg =
          Array.isArray(err?.errors) && err.errors.length > 0
            ? err.errors.map((item) => item.message).join('. ')
            : parsed.message;
        setFormError(detailMsg);
        showError(detailMsg);
      } finally {
        setSubmitting(false);
      }
    },
    [formData, isEdit, tourId, navigate, showSuccess, showError]
  );

  return {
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
  };
};

export default useTourForm;
