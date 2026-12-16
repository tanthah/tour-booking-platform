import AdminImageGallery from '../../../shared/components/AdminImageGallery';

/**
 * Gallery hiển thị ảnh đánh giá trong phân hệ Quản trị.
 */
const ReviewImageGallery = ({ images = [], thumbSize = 52 }) => (
  <AdminImageGallery images={images} thumbSize={thumbSize} title="Ảnh đánh giá" />
);

export default ReviewImageGallery;
