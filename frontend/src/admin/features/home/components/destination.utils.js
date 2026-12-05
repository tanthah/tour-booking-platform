export const MAX_DESTINATIONS = 10;

export const INITIAL_DESTINATION_FORM = {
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
export function buildPreviewTargetUrl(item) {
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
 * Kiểm tra hợp lệ dữ liệu form điểm đến trước khi gửi API
 */
export function validateDestinationForm(formData) {
  if (!formData.title.trim()) return 'Vui lòng nhập tên hiển thị cho mục điểm đến.';
  if (!formData.image_url) return 'Vui lòng tải lên ảnh đại diện cho mục điểm đến.';
  if (formData.link_type === 'CATEGORY' && !formData.category_ref) {
    return 'Vui lòng chọn Danh mục Tour liên kết.';
  }
  if (formData.link_type === 'DESTINATION' && !formData.link_value.trim()) {
    return 'Vui lòng chọn hoặc nhập tên điểm đến chính của tour.';
  }
  if (formData.link_type === 'CUSTOM_URL' && !formData.link_value.trim()) {
    return 'Vui lòng nhập đường dẫn tùy chỉnh.';
  }
  return null;
}

/**
 * Chuyển đối tượng điểm đến từ API sang state form chỉnh sửa
 */
export function mapDestinationToForm(item) {
  return {
    title: item.title || '',
    subtitle: item.subtitle || '',
    image_url: item.image_url || '',
    image_public_id: item.image_public_id || '',
    link_type: item.link_type || 'CATEGORY',
    category_ref: item.category_ref?._id || item.category_ref || '',
    link_value: item.link_value || '',
    sort_order: item.sort_order ?? 0,
    is_active: item.is_active !== false,
  };
}
