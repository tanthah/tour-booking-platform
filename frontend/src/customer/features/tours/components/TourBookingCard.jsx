import { Button } from 'react-bootstrap';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Users,
  Minus,
  Plus,
  CreditCard,
  ArrowRight,
  ShoppingCart,
  AlertTriangle,
  Ban,
} from 'lucide-react';
import FavoriteButton from '../../wishlist/components/FavoriteButton';
import { formatCurrency, formatDate, formatTime, formatDateTime } from '../../../shared/utils/formatters';

const getRemainingSlots = (dep) => {
  if (!dep) return 0;
  return (
    dep.remaining_slots ??
    dep.available_slots ??
    Math.max(0, (dep.total_slots || 0) - (dep.booked_slots || 0) - (dep.reserved_slots || 0))
  );
};

const isDepartureBookable = (dep) => Boolean(dep && dep.status === 'OPEN' && getRemainingSlots(dep) > 0);

const isDepartureLowSeat = (dep) => {
  if (!isDepartureBookable(dep)) return false;
  if (typeof dep.is_low_seat === 'boolean') return dep.is_low_seat;
  const remaining = getRemainingSlots(dep);
  const total = Number(dep.total_slots || 0);
  return remaining <= 5 || (total > 0 && remaining / total <= 0.2);
};

/**
 * TourBookingCard Component - Khối đặt tour, chọn lịch khởi hành (kèm cảnh báo gần hết chỗ & chặn ngày FULL) và chọn số lượng hành khách.
 */
const TourBookingCard = ({
  tour,
  departures,
  selectedDeparture,
  setSelectedDeparture,
  adults,
  setAdults,
  childrenCount,
  setChildren,
  babies,
  setBabies,
  unitPrice,
  childPrice,
  babyPrice,
  totalPrice,
  canAddPassenger,
  handleAddToCart,
  handleBuyNow,
  addingToCart,
  buyingNow,
  isAddedToCart,
}) => {
  const availableSlots = getRemainingSlots(selectedDeparture);
  const selectedIsBookable = isDepartureBookable(selectedDeparture);
  const selectedIsFull = Boolean(selectedDeparture && !selectedIsBookable);
  const selectedIsLowSeat = isDepartureLowSeat(selectedDeparture);

  const openDepartures = (departures || []).filter(isDepartureBookable);
  const alternativeDeparture = openDepartures.find((dep) => dep._id !== selectedDeparture?._id) || null;
  const isBusy = addingToCart || buyingNow;

  return (
    <div className="tour-booking-card">
      <h3 className="tour-booking-title">
        <Calendar size={20} aria-hidden="true" />
        <span>Chuyến đi của bạn</span>
      </h3>

      {/* 1. LỊCH KHỞI HÀNH */}
      <div className="tour-departure-schedule mb-3">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h4 className="tour-departure-heading m-0">
            <Calendar size={16} style={{ color: 'var(--cust-primary)' }} aria-hidden="true" />
            <span>Lịch khởi hành</span>
          </h4>
          <span className="tour-departure-count-pill">
            {openDepartures.length} đợt còn chỗ
          </span>
        </div>

        {departures && departures.length > 0 ? (
          <div className="tour-departure-list-scroll">
            {departures.map((dep) => {
              const isSelected = selectedDeparture?._id === dep._id;
              const currentSlots = getRemainingSlots(dep);
              const isAvailable = isDepartureBookable(dep);
              const isLow = isDepartureLowSeat(dep);
              const depDate = new Date(dep.start_datetime || dep.departure_date);
              const dayOfWeek = depDate.toLocaleDateString('vi-VN', { weekday: 'short' });
              const dateStr = formatDate(depDate);
              const timeStr = formatTime(depDate);
              const meetingPoint = dep.meeting_point || dep.meeting_point_address;

              return (
                <div
                  key={dep._id}
                  onClick={() => setSelectedDeparture(dep)}
                  className={`tour-departure-item ${isSelected ? 'selected' : ''} ${!isAvailable ? 'disabled' : ''}`}
                >
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-1 flex-wrap">
                        <span className="tour-departure-weekday">{dayOfWeek}</span>
                        <strong className="tour-departure-date">{dateStr}</strong>
                        <span className="text-muted tabular-nums" style={{ fontSize: '0.75rem' }}>({timeStr})</span>
                        {isSelected && isAvailable && (
                          <CheckCircle2 size={14} className="text-success" aria-hidden="true" />
                        )}
                      </div>
                      {meetingPoint && (
                        <div className="tour-departure-subinfo text-truncate" title={meetingPoint}>
                          <MapPin size={12} aria-hidden="true" />
                          <span>Tập trung: {meetingPoint}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-end flex-shrink-0">
                      {!isAvailable ? (
                        <span className="badge-soldout">Hết chỗ</span>
                      ) : isLow ? (
                        <span className="badge-low-seat">Sắp hết · {currentSlots}</span>
                      ) : (
                        <span className="badge-available">Còn {currentSlots} chỗ</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="alert alert-warning py-2 px-3 m-0" style={{ fontSize: '0.8125rem' }}>
            Hiện chưa có đợt khởi hành nào. Bạn vui lòng liên hệ tư vấn để được hỗ trợ.
          </div>
        )}

        {/* Cảnh báo rõ khi ngày chọn đã HẾT CHỖ (FULL) và gợi ý chọn ngày khác */}
        {selectedIsFull && (
          <div className="tour-departure-alert-full mt-2">
            <div className="d-flex align-items-start gap-2">
              <Ban size={16} className="flex-shrink-0 mt-1" />
              <div>
                <strong>Ngày khởi hành này đã hết chỗ (FULL).</strong>
                <div>Vui lòng chọn ngày khởi hành khác để tiếp tục đặt tour.</div>
                {alternativeDeparture && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger mt-2 py-1 px-2"
                    style={{ fontSize: '12px', fontWeight: 600 }}
                    onClick={() => setSelectedDeparture(alternativeDeparture)}
                  >
                    Chọn ngày còn chỗ gần nhất (
                    {formatDate(alternativeDeparture.start_datetime || alternativeDeparture.departure_date)}
                    )
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cảnh báo rõ khi ngày chọn SẮP HẾT CHỖ */}
        {selectedIsLowSeat && (
          <div className="tour-departure-alert-low mt-2">
            <div className="d-flex align-items-start gap-2">
              <AlertTriangle size={16} className="flex-shrink-0 mt-1" />
              <div>
                <strong>Sắp hết chỗ!</strong> Chỉ còn <strong>{availableSlots} chỗ</strong> trống cho đợt khởi hành này.
                {alternativeDeparture ? ' Hãy đặt ngay hoặc cân nhắc chọn ngày khác nếu đi nhóm đông.' : ' Hãy đặt sớm để giữ chỗ.'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. THÔNG TIN TOUR ĐÃ CHỌN */}
      <div className="tour-booking-mini-item">
        <img src={tour.main_image} alt={tour.title} className="tour-booking-mini-img" />
        <div className="min-w-0" style={{ flex: 1 }}>
          <h5 className="tour-booking-mini-title">{tour.title}</h5>
          <div className="d-flex align-items-center gap-1" style={{ fontSize: '12px' }}>
            {selectedIsBookable && <CheckCircle2 size={14} className="text-success flex-shrink-0" />}
            {selectedIsFull && <Ban size={14} className="text-danger flex-shrink-0" />}
            <span
              style={{
                color: selectedIsFull
                  ? 'var(--cust-danger)'
                  : selectedIsLowSeat
                    ? 'var(--cust-primary-hover)'
                    : selectedIsBookable
                      ? 'var(--cust-success)'
                      : 'var(--cust-muted)',
                fontWeight: 600,
              }}
            >
              {!selectedDeparture
                ? 'Vui lòng chọn ngày khởi hành'
                : selectedIsFull
                ? 'Đợt đã hết chỗ — vui lòng chọn ngày khác'
                : selectedIsLowSeat
                ? `Sắp hết chỗ: chỉ còn ${availableSlots} chỗ`
                : `Đã chọn đợt: còn ${availableSlots} chỗ`}
            </span>
          </div>
        </div>
      </div>

      {/* Thông tin thông số tour */}
      <div className="tour-booking-info-box mb-3">
        <div className="tour-booking-info-row">
          <span className="tour-booking-info-label">
            <Clock size={14} /> Thời gian:
          </span>
          <strong className="tour-booking-info-val">{tour.duration}</strong>
        </div>
        <div className="tour-booking-info-row">
          <span className="tour-booking-info-label">
            <MapPin size={14} /> Điểm đến:
          </span>
          <strong className="tour-booking-info-val">{tour.destination_location}</strong>
        </div>
        {selectedDeparture && (
          <>
            <div className="tour-booking-info-row">
              <span className="tour-booking-info-label">
                <Clock size={14} /> Thời gian bắt đầu:
              </span>
              <strong className="tour-booking-info-val tabular-nums">
                {formatDateTime(selectedDeparture.start_datetime || selectedDeparture.departure_date)}
              </strong>
            </div>
            {(selectedDeparture.meeting_point || selectedDeparture.meeting_point_address) && (
              <div className="tour-booking-meeting-box">
                <div className="tour-booking-meeting-label">
                  <MapPin size={14} className="text-danger flex-shrink-0" />
                  <span>Địa điểm tập trung:</span>
                </div>
                <div className="tour-booking-meeting-address">
                  {selectedDeparture.meeting_point || selectedDeparture.meeting_point_address}
                </div>
                <div className="tour-booking-meeting-note">
                  * Khách tự túc di chuyển đến địa điểm tập trung đúng giờ.
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 3. BỘ CHỌN SỐ LƯỢNG HÀNH KHÁCH */}
      <div className="mb-3">
        <div className="tour-booking-pax-heading">Số lượng hành khách</div>

        {[
          {
            key: 'adult',
            label: 'Người lớn',
            qty: adults,
            price: unitPrice,
            onDec: () => setAdults(Math.max(1, adults - 1)),
            onInc: () => { if (canAddPassenger) setAdults(adults + 1); },
            min: 1,
          },
          {
            key: 'child',
            label: 'Trẻ em',
            qty: childrenCount,
            price: childPrice,
            onDec: () => setChildren(Math.max(0, childrenCount - 1)),
            onInc: () => { if (canAddPassenger) setChildren(childrenCount + 1); },
            min: 0,
          },
          {
            key: 'baby',
            label: 'Em bé',
            qty: babies,
            price: babyPrice,
            onDec: () => setBabies(Math.max(0, babies - 1)),
            onInc: () => { if (canAddPassenger) setBabies(babies + 1); },
            min: 0,
          },
        ].map((row) => (
          <div key={row.key} className="tour-booking-pax-row">
            <span className="tour-booking-pax-name">
              <Users size={15} className="tour-booking-pax-icon" />
              <span>{row.label}</span>
            </span>

            <div className="tour-booking-stepper">
              <button
                type="button"
                className="tour-booking-qty-btn"
                onClick={row.onDec}
                disabled={row.qty <= row.min}
                aria-label={`Giảm số lượng ${row.label}`}
              >
                <Minus size={12} />
              </button>
              <span className="tour-booking-qty-val">{row.qty}</span>
              <button
                type="button"
                className="tour-booking-qty-btn"
                onClick={row.onInc}
                disabled={!canAddPassenger}
                aria-label={`Tăng số lượng ${row.label}`}
              >
                <Plus size={12} />
              </button>
            </div>

            <span className="tour-booking-pax-price tabular-nums">
              {row.qty} × {formatCurrency(row.price)}
            </span>
          </div>
        ))}
      </div>

      {/* 4. TỔNG CỘNG VÀ NÚT HÀNH ĐỘNG */}
      <div className="tour-booking-total-row">
        <span className="tour-booking-total-label">Tổng cộng:</span>
        <span className="tour-booking-total tabular-nums">{formatCurrency(totalPrice)}</span>
      </div>

      <div className="d-flex gap-2 mt-3 align-items-center">
        <FavoriteButton tour={tour} className="tour-booking-wishlist-btn" />

        <Button
          variant="primary"
          onClick={handleBuyNow}
          className="tour-booking-buy-btn flex-grow-1 m-0"
          disabled={!selectedIsBookable || isBusy}
        >
          <CreditCard size={17} aria-hidden="true" />
          <span>
            {!selectedDeparture
              ? 'Chọn ngày khởi hành'
              : selectedIsFull
              ? 'Đã hết chỗ — chọn ngày khác'
              : buyingNow
              ? 'Đang chuyển...'
              : 'Thanh toán ngay'}
          </span>
          {selectedIsBookable && !buyingNow && <ArrowRight size={16} aria-hidden="true" />}
        </Button>
      </div>

      <button
        type="button"
        onClick={handleAddToCart}
        className="cust-btn-blue-outline tour-booking-cart-btn mt-2"
        disabled={!selectedIsBookable || isBusy}
      >
        <ShoppingCart size={17} aria-hidden="true" />
        <span>
          {selectedIsFull
            ? 'Vui lòng chọn ngày khác'
            : addingToCart
            ? 'Đang thêm...'
            : isAddedToCart
            ? 'Đã thêm vào giỏ hàng'
            : 'Thêm vào giỏ hàng'}
        </span>
      </button>
    </div>
  );
};

export default TourBookingCard;
