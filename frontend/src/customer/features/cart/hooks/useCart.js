import { useState, useEffect, useCallback } from 'react';
import cartApi from '../api/cart.api';
import { getCustomerToken } from '../../../shared/constants/storageKeys';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';

/**
 * Custom hook quản lý trạng thái và thao tác giỏ tour (Frontend Customer).
 */
const useCart = () => {
  const { showError, showSuccess } = useCustomerFeedback();
  const hasInitialToken = Boolean(getCustomerToken());
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(hasInitialToken);
  const [error, setError] = useState(hasInitialToken ? null : 'Vui lòng đăng nhập để xem giỏ hàng.');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!getCustomerToken()) {
      setLoading(false);
      setError('Vui lòng đăng nhập để xem giỏ hàng.');
      setCart(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await cartApi.getCart();
      if (res?.success && res.data) {
        setCart(res.data);
      }
    } catch (err) {
      setError(err.message || 'Không thể tải giỏ hàng.');
      setCart(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateQuantity = async (itemId, payload) => {
    try {
      setActionLoading(true);
      const data = typeof payload === 'number' ? { quantity: payload } : payload;
      const res = await cartApi.updateItem(itemId, data);
      if (res?.success && res.data) {
        setCart(res.data);
      }
    } catch (err) {
      showError(err.message || 'Không thể cập nhật thông tin tour trong giỏ.');
    } finally {
      setActionLoading(false);
    }
  };

  const removeItem = async (itemId) => {
    try {
      setActionLoading(true);
      const res = await cartApi.removeItem(itemId);
      if (res?.success && res.data) {
        setCart(res.data);
        window.dispatchEvent(new Event('cartUpdated'));
      }
    } catch (err) {
      showError(err.message || 'Không thể xóa tour khỏi giỏ hàng.');
    } finally {
      setActionLoading(false);
    }
  };

  // Xóa toàn bộ item khỏi giỏ hàng (tuần tự để tránh xung đột ghi document Cart)
  const clearCart = async () => {
    if (!cart?.items?.length) return;
    try {
      setActionLoading(true);
      let latestCart = null;
      for (const item of cart.items) {
        const res = await cartApi.removeItem(item._id);
        if (res?.success && res.data) {
          latestCart = res.data;
        }
      }
      if (latestCart) {
        setCart(latestCart);
      } else {
        await fetchCart();
      }
      showSuccess('Đã xóa toàn bộ tour trong giỏ hàng.');
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      showError(err.message || 'Không thể xóa toàn bộ giỏ hàng.');
      await fetchCart();
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    if (!getCustomerToken()) return undefined;
    let active = true;

    cartApi
      .getCart()
      .then((res) => {
        if (!active) return;
        if (res?.success && res.data) {
          setCart(res.data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Không thể tải giỏ hàng.');
        setCart(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    cart,
    loading,
    error,
    actionLoading,
    fetchCart,
    updateQuantity,
    removeItem,
    clearCart,
  };
};

export default useCart;
