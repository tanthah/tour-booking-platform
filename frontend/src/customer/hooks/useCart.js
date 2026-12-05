import { useState, useEffect, useCallback } from 'react';
import axiosClient from '../shared/lib/api-client';
import { getCustomerToken } from '../shared/constants/storageKeys';

/**
 * Custom hook quản lý logic giỏ hàng
 * Gọi API backend để lấy, thêm, sửa, xóa item trong giỏ
 */
const useCart = () => {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Lấy giỏ hàng từ backend
  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await axiosClient.get('/cart');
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

  // Cập nhật số lượng item
  const updateQuantity = async (itemId, payload) => {
    try {
      setActionLoading(true);
      const data = typeof payload === 'number' ? { quantity: payload } : payload;
      const res = await axiosClient.patch(`/cart/items/${itemId}`, data);
      if (res?.success && res.data) {
        setCart(res.data);
      }
    } catch (err) {
      alert(err.message || 'Không thể cập nhật số lượng.');
    } finally {
      setActionLoading(false);
    }
  };

  // Xóa item khỏi giỏ
  const removeItem = async (itemId) => {
    try {
      setActionLoading(true);
      const res = await axiosClient.delete(`/cart/items/${itemId}`);
      if (res?.success && res.data) {
        setCart(res.data);
        window.dispatchEvent(new Event('cartUpdated'));
      }
    } catch (err) {
      alert(err.message || 'Không thể xóa item.');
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
        const res = await axiosClient.delete(`/cart/items/${item._id}`);
        if (res?.success && res.data) {
          latestCart = res.data;
        }
      }
      if (latestCart) {
        setCart(latestCart);
      } else {
        await fetchCart();
      }
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      alert(err.message || 'Không thể xóa toàn bộ giỏ hàng.');
      await fetchCart();
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    const token = getCustomerToken();
    if (token) {
      fetchCart();
    } else {
      setLoading(false);
      setError('Vui lòng đăng nhập để xem giỏ hàng.');
      setCart(null);
    }
  }, [fetchCart]);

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
