import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toursApi from '../api/tours.api';
import reviewService from '../../reviews/api/reviews.api';
import { getCustomerToken } from '../../../shared/constants/storageKeys';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';

const EMPTY_REVIEWS = {
  reviews: [],
  stats: { averageRating: 0, totalReviews: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
  pagination: { page: 1, limit: 10, total: 0, totalPages: 1, hasNextPage: false, hasPrevPage: false },
};

/**
 * Custom hook gom state tải chi tiết tour, lịch khởi hành, tour tương tự, đánh giá và thao tác giỏ hàng.
 */
const useTourDetail = (tourId) => {
  const navigate = useNavigate();
  const { showSuccess, showWarning, showError } = useCustomerFeedback();

  const [tour, setTour] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState('');
  const [departures, setDepartures] = useState([]);
  const [selectedDeparture, setSelectedDeparture] = useState(null);
  const [similarTours, setSimilarTours] = useState([]);
  const [reviewsData, setReviewsData] = useState(EMPTY_REVIEWS);
  const [reviewEligibility, setReviewEligibility] = useState(null);

  const [adults, setAdults] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [babies, setBabies] = useState(0);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  useEffect(() => {
    const fetchTourDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const [tourRes, depRes, simRes] = await Promise.all([
          toursApi.getPublishedTourDetail(tourId),
          toursApi.getPublicDepartures(tourId),
          toursApi.getSimilarTours(tourId, 4).catch(() => null),
        ]);

        if (!tourRes?.success || !tourRes.data) {
          setError('Không tìm thấy thông tin tour.');
          return;
        }

        const tourDoc = tourRes.data;
        setTour(tourDoc);
        setActiveImage(tourDoc.main_image || '');
        const depList = depRes?.success && Array.isArray(depRes.data) ? depRes.data : [];
        setDepartures(depList);
        const firstBookable = depList.find((dep) => {
          const remaining =
            dep.remaining_slots ??
            dep.available_slots ??
            ((dep.total_slots || 0) - (dep.booked_slots || 0) - (dep.reserved_slots || 0));
          return dep.status === 'OPEN' && remaining > 0;
        });
        setSelectedDeparture(firstBookable || depList[0] || null);
        setSimilarTours(simRes?.success && Array.isArray(simRes.data?.tours) ? simRes.data.tours : []);

        reviewService.getTourReviews(tourDoc._id)
          .then((revRes) => {
            if (revRes?.success && revRes.data) setReviewsData(revRes.data);
          })
          .catch(() => {});

        if (getCustomerToken()) {
          reviewService.checkEligibility(tourDoc._id)
            .then((eligRes) => {
              if (eligRes?.success && eligRes.data) setReviewEligibility(eligRes.data);
            })
            .catch(() => setReviewEligibility(null));
        } else {
          setReviewEligibility(null);
        }
      } catch (err) {
        setError(err.message || 'Lỗi khi tải thông tin tour.');
      } finally {
        setLoading(false);
      }
    };

    if (tourId) fetchTourDetail();
  }, [tourId]);

  const unitPrice = tour ? (tour.sale_price ?? tour.original_price ?? 0) : 0;
  const childPrice = tour ? (tour.price_child ?? Math.round(unitPrice * 0.6)) : 0;
  const babyPrice = tour ? (tour.price_baby ?? Math.round(unitPrice * 0.2)) : 0;
  const totalPrice = (adults * unitPrice) + (childrenCount * childPrice) + (babies * babyPrice);
  const availableSlots = selectedDeparture
    ? (selectedDeparture.remaining_slots ?? selectedDeparture.available_slots ?? (selectedDeparture.total_slots - selectedDeparture.booked_slots - selectedDeparture.reserved_slots))
    : 0;
  const isSelectedDepartureBookable = Boolean(
    selectedDeparture && selectedDeparture.status === 'OPEN' && availableSlots > 0
  );
  const canAddPassenger = isSelectedDepartureBookable && (adults + childrenCount + babies) < availableSlots;

  const handleAddToCart = async () => {
    if (!getCustomerToken()) {
      showWarning('Vui lòng đăng nhập để thêm tour vào giỏ hàng.');
      window.dispatchEvent(new Event('tourgo:open-login'));
      return;
    }
    if (!selectedDeparture) {
      showWarning('Vui lòng chọn đợt khởi hành.');
      return;
    }
    if (!isSelectedDepartureBookable) {
      showWarning('Đợt khởi hành này đã hết chỗ. Vui lòng chọn ngày khởi hành khác.');
      return;
    }
    try {
      setAddingToCart(true);
      await toursApi.addToCart({
        tour_id: tour._id,
        departure_id: selectedDeparture._id,
        quantity_adult: adults,
        quantity_child: childrenCount,
        quantity_baby: babies,
      });
      setIsAddedToCart(true);
      showSuccess('Đã thêm tour vào giỏ hàng.');
      window.dispatchEvent(new Event('cartUpdated'));
      setTimeout(() => setIsAddedToCart(false), 3000);
    } catch (err) {
      showError(err.response?.data?.message || err.message || 'Không thể thêm tour vào giỏ hàng.');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!getCustomerToken()) {
      showWarning('Vui lòng đăng nhập để tiến hành đặt tour.');
      window.dispatchEvent(new Event('tourgo:open-login'));
      return;
    }
    if (!selectedDeparture) {
      showWarning('Vui lòng chọn đợt khởi hành.');
      return;
    }
    if (!isSelectedDepartureBookable) {
      showWarning('Đợt khởi hành này đã hết chỗ. Vui lòng chọn ngày khởi hành khác.');
      return;
    }
    try {
      setBuyingNow(true);
      const res = await toursApi.addToCart({
        tour_id: tour._id,
        departure_id: selectedDeparture._id,
        quantity_adult: adults,
        quantity_child: childrenCount,
        quantity_baby: babies,
      });
      window.dispatchEvent(new Event('cartUpdated'));
      const cartItems = res?.data?.items || [];
      const matched = cartItems.find(
        (it) => String(it.tour_id) === String(tour._id)
          && String(it.departure_id || '') === String(selectedDeparture._id || '')
      );
      navigate('/checkout', { state: matched ? { selectedItems: [matched._id] } : undefined });
    } catch (err) {
      showError(err.response?.data?.message || err.message || 'Không thể tiến hành đặt tour.');
    } finally {
      setBuyingNow(false);
    }
  };

  return {
    tour,
    loading,
    error,
    activeImage,
    setActiveImage,
    departures,
    selectedDeparture,
    setSelectedDeparture,
    similarTours,
    reviewsData,
    setReviewsData,
    reviewEligibility,
    setReviewEligibility,
    adults,
    setAdults,
    childrenCount,
    setChildrenCount,
    babies,
    setBabies,
    unitPrice,
    childPrice,
    babyPrice,
    totalPrice,
    canAddPassenger,
    isAddedToCart,
    addingToCart,
    buyingNow,
    handleAddToCart,
    handleBuyNow,
  };
};

export default useTourDetail;
