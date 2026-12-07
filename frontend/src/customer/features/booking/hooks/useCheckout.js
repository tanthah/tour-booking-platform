import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axiosClient from '../../../shared/lib/api-client';
import { getCustomerToken } from '../../../shared/constants/storageKeys';
import bookingApi from '../api/booking.api';
import { validateCustomerInfo, validateAllPassengers } from '../components/checkoutValidation';
import {
  createInitialPassengers,
  buildOrderPayload,
  loadInitialCustomer,
  validateAndApplyCoupon,
  fetchBestCouponRecommendation,
  checkDepositEligibility,
} from '../components/checkoutHelpers';
import { createZaloPayPayment } from '../../payment/api/payment.api';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';
import { formatCurrency } from '../../../shared/utils/formatters';

export const useCheckout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showWarning } = useCustomerFeedback();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedCartItems, setSelectedCartItems] = useState([]);

  const [customerInfo, setCustomerInfo] = useState({
    full_name: '', phone: '', email: '', date_of_birth: '', id_number: '', gender: 'MALE', note: '',
  });

  const [useBookerInfo, setUseBookerInfo] = useState(true);
  const [customerErrors, setCustomerErrors] = useState({});
  const [passengerErrors, setPassengerErrors] = useState({});
  const [passengers, setPassengers] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('ZALOPAY');
  const [paymentType, setPaymentType] = useState('FULL');

  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [couponError, setCouponError] = useState(false);

  // ZaloPay QR Modal State
  const [showZaloPayModal, setShowZaloPayModal] = useState(false);
  const [zaloPayModalData, setZaloPayModalData] = useState(null);

  useEffect(() => {
    const token = getCustomerToken();
    if (!token) {
      showWarning('Vui lòng đăng nhập để tiến hành đặt tour.');
      navigate('/gio-hang');
      return;
    }

    const initCheckout = async () => {
      try {
        setLoading(true);
        const loadedCustomer = await loadInitialCustomer(axiosClient);
        setCustomerInfo(loadedCustomer);

        const cartRes = await bookingApi.getCart();
        const items = cartRes?.data?.items || [];
        const stateSelectedIds = location.state?.selectedItems;

        let filtered = items;
        if (Array.isArray(stateSelectedIds) && stateSelectedIds.length > 0) {
          filtered = items.filter((it) => stateSelectedIds.includes(it._id));
        }

        if (filtered.length === 0) {
          setErrorMsg('Không có tour nào được chọn để thanh toán.');
          setLoading(false);
          return;
        }

        // Q2 / HIGH-02: Bảo đảm mỗi đơn đặt tour chỉ chứa duy nhất 1 tour
        const singleTourSelection = filtered.slice(0, 1);

        setSelectedCartItems(singleTourSelection);
        const initialPassengers = createInitialPassengers(singleTourSelection, loadedCustomer);
        setPassengers(initialPassengers);
        setUseBookerInfo(true);
      } catch (err) {
        setErrorMsg(err.message || 'Lỗi khi tải thông tin giỏ hàng.');
      } finally {
        setLoading(false);
      }
    };

    initCheckout();
  }, [location.state, navigate, showWarning]);

  const handleCustomerInfoChange = (field, value) => {
    setCustomerInfo((prev) => {
      const next = { ...prev, [field]: value };
      if (useBookerInfo) {
        setPassengers((pList) => {
          const nextList = [...pList];
          if (nextList[0]) nextList[0] = { ...nextList[0], [field]: value };
          return nextList;
        });
      }
      return next;
    });

    if (customerErrors[field]) {
      setCustomerErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handlePassengerChange = (index, field, value) => {
    setPassengers((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });

    if (passengerErrors[index]?.[field]) {
      setPassengerErrors((prev) => {
        const next = { ...prev };
        if (next[index]) {
          const fErrors = { ...next[index] };
          delete fErrors[field];
          if (Object.keys(fErrors).length === 0) delete next[index];
          else next[index] = fErrors;
        }
        return next;
      });
    }
  };

  const handleToggleBookerInfo = (shouldUse) => {
    setUseBookerInfo(shouldUse);
    setPassengers((prev) => {
      const updated = [...prev];
      if (updated[0]) {
        const bData = shouldUse
          ? { full_name: customerInfo.full_name || '', phone: customerInfo.phone || '', email: customerInfo.email || '', gender: customerInfo.gender || 'MALE', date_of_birth: customerInfo.date_of_birth || '', id_number: customerInfo.id_number || '' }
          : { full_name: '', phone: '', email: '', gender: 'MALE', date_of_birth: '', id_number: '' };
        updated[0] = { ...updated[0], ...bData };
      }
      return updated;
    });

    setPassengerErrors((prev) => {
      const next = { ...prev };
      delete next[0];
      return next;
    });
  };

  const subtotal = selectedCartItems.reduce((sum, item) => sum + (item.item_total || 0), 0);
  const depositEligibility = checkDepositEligibility(selectedCartItems);

  useEffect(() => {
    if (!depositEligibility.allowed && (paymentType === 'DEPOSIT' || paymentType === 'DEPOSIT_30')) {
      setPaymentType('FULL');
    }
  }, [depositEligibility.allowed, paymentType]);

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return;
    try {
      const data = await validateAndApplyCoupon(axiosClient, { code, subtotal, selectedCartItems });
      setDiscount(data.discountAmount || 0);
      setAppliedCoupon(code);
      setCouponMessage(`Áp dụng "${code}" (-${data.coupon?.discount_percent}%) thành công! Giảm ${formatCurrency(data.discountAmount || 0)}`);
      setCouponError(false);
    } catch (err) {
      setDiscount(0);
      setAppliedCoupon('');
      setCouponMessage(err?.message || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.');
      setCouponError(true);
    }
  };

  const handleRecommendCoupon = async () => {
    try {
      const data = await fetchBestCouponRecommendation(axiosClient, { subtotal, selectedCartItems });
      if (data?.bestCoupon) {
        const b = data.bestCoupon;
        setCouponCode(b.code);
        setDiscount(b.discount_amount || 0);
        setAppliedCoupon(b.code);
        setCouponMessage(`Đã áp dụng mã tốt nhất "${b.code}" (-${b.discount_percent}%). Giảm ${formatCurrency(b.discount_amount || 0)}`);
        setCouponError(false);
      } else {
        setCouponMessage('Chưa có mã giảm giá phù hợp cho tour trong đơn.');
        setCouponError(true);
      }
    } catch (err) {
      setCouponMessage(err?.message || 'Không thể tìm mã giảm giá phù hợp.');
      setCouponError(true);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode('');
    setDiscount(0);
    setAppliedCoupon('');
    setCouponMessage('');
    setCouponError(false);
  };

  const totalAmount = Math.max(0, subtotal - discount);

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const custVal = validateCustomerInfo(customerInfo);
    if (!custVal.isValid) {
      setCustomerErrors(custVal.errors);
      setErrorMsg('Vui lòng kiểm tra lại thông tin người đặt tour.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const passVal = validateAllPassengers(passengers);
    if (!passVal.isValid) {
      setPassengerErrors(passVal.passengerErrors);
      setErrorMsg(`Vui lòng hoàn tất thông tin cho Hành khách ${passVal.firstErrorIndex + 1}.`);
      window.scrollTo({ top: 220, behavior: 'smooth' });
      return;
    }

    const payload = buildOrderPayload(customerInfo, selectedCartItems, passengers, paymentMethod, appliedCoupon, paymentType);

    try {
      setSubmitting(true);
      const res = await bookingApi.createOrder(payload);
      const order = res?.data;
      window.dispatchEvent(new Event('cartUpdated'));

      if (order && order._id) {
        if (paymentMethod === 'ZALOPAY') {
          try {
            const pType = paymentType === 'DEPOSIT_30' || paymentType === 'DEPOSIT' ? 'deposit' : 'full';
            const zpData = await createZaloPayPayment({
              orderId: order._id,
              paymentType: pType,
            });
            setZaloPayModalData({ ...zpData, order });
            setShowZaloPayModal(true);
            return;
          } catch (zpErr) {
            setErrorMsg(zpErr.message || 'Đặt tour thành công nhưng mở ZaloPay lỗi. Vui lòng thử lại trong chi tiết đơn.');
          }
        }
        navigate(`/don-hang/${order._id}`, { state: { justCreated: true } });
      } else {
        navigate('/ho-so-ca-nhan');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Đặt tour không thành công. Vui lòng kiểm tra lại.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = () => {
    setShowZaloPayModal(false);
    const orderId = zaloPayModalData?.order?._id;
    if (orderId) {
      navigate(`/don-hang/${orderId}`, { state: { justPaid: true } });
    } else {
      navigate('/ho-so-ca-nhan', { state: { tab: 'orders' } });
    }
  };

  const handleCloseZaloPayModal = () => {
    setShowZaloPayModal(false);
    navigate('/ho-so-ca-nhan', { state: { tab: 'orders' } });
  };

  return {
    loading, submitting, errorMsg, setErrorMsg, selectedCartItems, customerInfo, customerErrors,
    handleCustomerInfoChange, passengers, passengerErrors, handlePassengerChange, useBookerInfo,
    handleToggleBookerInfo, paymentMethod, setPaymentMethod, paymentType, setPaymentType,
    depositEligibility, subtotal, totalAmount, couponCode, setCouponCode, discount, appliedCoupon,
    couponMessage, couponError, handleApplyCoupon, handleRecommendCoupon, handleRemoveCoupon,
    handleSubmitOrder, showZaloPayModal, setShowZaloPayModal, zaloPayModalData, handlePaymentSuccess,
    handleCloseZaloPayModal,
  };
};

export default useCheckout;
