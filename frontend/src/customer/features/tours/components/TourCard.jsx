import { Link } from 'react-router-dom';
import { Clock, MapPin, Calendar, Star } from 'lucide-react';
import FavoriteButton from '../../wishlist/components/FavoriteButton';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';

/**
 * TourCard Component - Thẻ hiển thị sản phẩm Tour
 * Không hiển thị mã tour theo yêu cầu thiết kế
 */
const TourCard = ({ tour = {} }) => {
  const tourId = tour._id || tour.id || '';
  const title = tour.title || 'Chưa cập nhật tên tour';
  const image =
    tour.main_image ||
    tour.image ||
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=600&auto=format&fit=crop';

  // 1. Lấy giá bán hiện tại: ưu tiên sale_price từ backend, fallback sang price hoặc original_price
  const currentPrice = typeof tour.sale_price === 'number'
    ? tour.sale_price
    : (typeof tour.price === 'number'
      ? tour.price
      : (typeof tour.original_price === 'number' ? tour.original_price : 0));

  // 2. Lấy giá gốc: từ original_price hoặc oldPrice
  const originalPrice = typeof tour.original_price === 'number'
    ? tour.original_price
    : (typeof tour.oldPrice === 'number' ? tour.oldPrice : 0);

  // 3. Phần trăm giảm giá được cấu hình từ Tour
  const discountPercent = typeof tour.discount_percent === 'number' ? tour.discount_percent : 0;

  // 4. Chỉ coi là CÓ GIẢM GIÁ khi có chênh lệch giá thật
  const hasDiscount = (discountPercent > 0 && currentPrice < originalPrice) ||
    (originalPrice > currentPrice && currentPrice > 0);

  // 5. Chuỗi hiển thị giá bán chính
  const priceDisplay = currentPrice > 0
    ? formatCurrency(currentPrice)
    : (typeof tour.price === 'string' && tour.price ? tour.price : 'Liên hệ');

  // 6. Giá cũ gạch ngang
  const oldPriceDisplay = hasDiscount && originalPrice > 0
    ? formatCurrency(originalPrice)
    : '';

  // 7. Huy hiệu giảm giá
  let discountDisplay = '';
  if (hasDiscount) {
    if (tour.discount) {
      discountDisplay = tour.discount.startsWith('-') ? tour.discount : `-${tour.discount}`;
    } else if (discountPercent > 0) {
      discountDisplay = `-${discountPercent}%`;
    } else if (originalPrice > 0) {
      const percent = Math.round(((originalPrice - currentPrice) / originalPrice) * 100);
      if (percent > 0) {
        discountDisplay = `-${percent}%`;
      }
    }
  }

  const departureDateDisplay = tour.departure_date
    ? formatDate(tour.departure_date)
    : (tour.departure || '');
  const duration = tour.duration || '';
  const destination = tour.destination_location || '';
  const rating = Number(tour.rating || 4.9).toFixed(1);

  // Số chỗ còn lại (nếu có)
  const hasSlotsInfo = typeof tour.remaining_slots === 'number' || typeof tour.slots === 'number';
  const slots = hasSlotsInfo ? (tour.remaining_slots ?? tour.slots) : null;

  const detailUrl = tourId ? `/tour/${tourId}` : '#';

  const renderStatusPill = () => {
    if (slots !== null) {
      return slots === 0 ? (
        <span className="tour-card-tag-pill is-soldout">Hết chỗ</span>
      ) : (
        <span className="tour-card-tag-pill is-available">Còn {slots} chỗ</span>
      );
    }
    if (tour.is_hot) {
      return <span className="tour-card-tag-pill is-hot">Hot</span>;
    }
    if (hasDiscount || tour.is_flash_sale) {
      return <span className="tour-card-tag-pill is-sale">Ưu đãi</span>;
    }
    return <span className="tour-card-tag-pill is-available">Còn chỗ</span>;
  };

  return (
    <div className="tour-card-item">
      {/* Hình ảnh Tour */}
      <div className="tour-card-image-wrap">
        <Link
          to={detailUrl}
          className="tour-card-img-link"
        >
          <img
            src={image}
            alt={title}
            className="tour-card-img"
            loading="lazy"
          />
          {discountDisplay && (
            <div className="tour-card-badge-sale">
              <span>Giảm {discountDisplay}</span>
            </div>
          )}
        </Link>
        <FavoriteButton tour={tour} className="tour-card-favorite" />
      </div>

      {/* Nội dung chi tiết Tour */}
      <div className="tour-card-body">
        <Link to={detailUrl} className="text-decoration-none">
          <h4 className="tour-card-title" title={title}>
            {title}
          </h4>
        </Link>

        {/* Thông tin phụ: Thời gian / Ngày khởi hành */}
        <div className="tour-card-subline">
          {duration && <span>{duration}</span>}
          {duration && departureDateDisplay && <span className="mx-1">•</span>}
          {departureDateDisplay && (
            <span className="d-inline-flex align-items-center gap-1">
              <Calendar size={12} />
              {departureDateDisplay}
            </span>
          )}
        </div>

        {/* Khối giá tiền */}
        <div className="tour-card-price-block">
          <div className="tour-card-price-new">{priceDisplay}</div>
          {oldPriceDisplay && (
            <div className="tour-card-old-row">
              <span className="tour-card-price-old">{oldPriceDisplay}</span>
              {discountDisplay && (
                <span className="tour-card-discount-pill">{discountDisplay}</span>
              )}
            </div>
          )}
        </div>

        {/* Đánh giá sao */}
        <div className="tour-card-rating-row">
          <span className="tour-card-star" aria-hidden="true">
            <Star size={13} fill="currentColor" />
          </span>
          <span className="tour-card-rating-val">{rating}</span>
        </div>

        {/* Footer thẻ: Điểm đến & Nhãn trạng thái */}
        <div className="tour-card-footer">
          <div className="tour-card-footer-meta">
            {destination ? (
              <span className="tour-card-meta-chip" title={destination}>
                <MapPin size={13} />
                <span className="text-truncate">{destination}</span>
              </span>
            ) : duration ? (
              <span className="tour-card-meta-chip">
                <Clock size={13} />
                <span>{duration}</span>
              </span>
            ) : null}
          </div>
          {renderStatusPill()}
        </div>
      </div>
    </div>
  );
};

export default TourCard;
