import { useState } from 'react';
import { Container } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Info,
  CreditCard,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import useCart from '../hooks/useCart';
import CartItem from '../components/CartItem';
import EmptyCart from '../components/EmptyCart';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import { useCustomerFeedback } from '../../../shared/hooks/useCustomerFeedback';
import { formatCurrency } from '../../../shared/utils/formatters';
import { getCustomerToken } from '../../../shared/constants/storageKeys';
import '../../../styles/cart.css';

/**
 * CartPage — Trang Giỏ hàng tour du lịch.
 * Áp dụng quy tắc Q2 / HIGH-02: mỗi đơn đặt tour chỉ chọn duy nhất 1 tour để thanh toán,
 * các tour còn lại được giữ nguyên trong giỏ hàng.
 */
const CartPage = () => {
  const navigate = useNavigate();
  const { cart, loading, error, actionLoading, updateQuantity, removeItem, clearCart } = useCart();
  const { showWarning, confirm } = useCustomerFeedback();

  // Lưu duy nhất 1 item được khách hàng chủ động chọn để checkout (Q2 / HIGH-02)
  const [manualSelectedId, setManualSelectedId] = useState(null);

  const items = cart?.items || [];
  const selectedItem =
    items.find((item) => item._id === manualSelectedId) ||
    items.find((item) => item.is_available && item.departure_id) ||
    items[0] ||
    null;

  const total = selectedItem?.item_total || 0;
  const totalSelectedPassengers = selectedItem
    ? selectedItem.quantity ||
      ((selectedItem.quantity_adult || 1) + (selectedItem.quantity_child || 0) + (selectedItem.quantity_baby || 0))
    : 0;

  const handleClearAll = async () => {
    if (!items.length) return;
    const confirmed = await confirm({
      title: 'Xóa toàn bộ giỏ hàng',
      description: 'Bạn có chắc chắn muốn xóa toàn bộ tour trong giỏ hàng?',
      confirmText: 'Xóa tất cả',
      cancelText: 'Hủy',
      variant: 'danger',
    });
    if (confirmed) {
      clearCart();
    }
  };

  const handleProceedToCheckout = () => {
    const token = getCustomerToken();
    if (!token) {
      showWarning('Vui lòng đăng nhập tài khoản để tiến hành đặt tour.');
      window.dispatchEvent(new Event('tourgo:open-login'));
      return;
    }
    if (!selectedItem) {
      showWarning('Vui lòng chọn 1 tour trong giỏ để đặt.');
      return;
    }
    if (!selectedItem.departure_id) {
      showWarning('Vui lòng chọn ngày khởi hành cho tour đã chọn trước khi đặt tour.');
      return;
    }
    if (selectedItem.is_departure_passed) {
      showWarning('Tour đã qua ngày khởi hành. Vui lòng chọn ngày khởi hành khác.');
      return;
    }
    if (!selectedItem.is_available || (selectedItem.remaining_slots !== undefined && selectedItem.remaining_slots <= 0)) {
      showWarning('Đợt khởi hành của tour đã hết chỗ hoặc ngừng mở bán. Vui lòng chọn ngày khởi hành khác.');
      return;
    }

    // Luôn mang đúng 1 tour sang /checkout; các tour còn lại giữ nguyên trong giỏ sau khi đặt
    navigate('/checkout', { state: { selectedItems: [selectedItem._id] } });
  };

  if (loading) {
    return (
      <div className="cart-page-wrapper">
        <LoadingState message="Đang tải giỏ hàng..." minHeight="50vh" />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyCart
        title={error}
        description=""
        actionTo="/"
        actionLabel="Về trang chủ"
        showIcon={false}
      />
    );
  }

  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="cart-page-wrapper">
      <CustomerBreadcrumb items={[{ label: 'Giỏ hàng' }]} />
      <Container>
        <div className="cart-shell">
          {/* Header trên cùng của giỏ hàng */}
          <div className="cart-shell-header">
            <div className="cart-shell-title-group">
              <div className="cart-header-icon-wrap">
                <ShoppingCart size={24} className="cart-header-icon" />
                <span className="cart-header-icon-badge">{items.length}</span>
              </div>
              <h1 className="cart-shell-title">Giỏ hàng tour du lịch</h1>
              <span className="cart-selected-pill">
                <span className="cart-selected-dot">{selectedItem ? 1 : 0}</span>
                <span>tour được chọn (tối đa 1 tour/đơn)</span>
              </span>
            </div>

            <button
              type="button"
              className="cart-clear-all-btn"
              onClick={handleClearAll}
              disabled={actionLoading}
            >
              <Trash2 size={15} />
              <span>Xóa tất cả</span>
            </button>
          </div>

          {/* Danh sách các tour trong giỏ */}
          <div className="cart-items-list">
            {items.map((item) => (
              <CartItem
                key={item._id}
                item={item}
                isSelected={selectedItem?._id === item._id}
                onSelect={setManualSelectedId}
                onUpdateQuantity={updateQuantity}
                onRemove={removeItem}
                actionLoading={actionLoading}
              />
            ))}
          </div>

          {/* Thanh tổng kết & hành động phía dưới */}
          <div className="cart-shell-footer">
            <div className="cart-note-box">
              <div className="cart-note-icon">
                <Info size={18} />
              </div>
              <div>
                <div className="cart-note-title">Quy tắc đặt tour</div>
                <div className="cart-note-text">
                  Mỗi đơn đặt tour chỉ gồm duy nhất <strong>1 tour</strong>. Các tour khác trong giỏ hàng vẫn được giữ nguyên để bạn đặt ở lượt tiếp theo.
                </div>
              </div>
            </div>

            <div className="cart-checkout-summary">
              <div className="cart-total-block">
                <div className="cart-total-row">
                  <span className="cart-total-heading">Tổng cộng:</span>
                  <span className="cart-summary-total tabular-nums">{formatCurrency(total)}</span>
                </div>
                <div className="cart-total-sub">
                  {selectedItem
                    ? `Đã chọn 1 tour (${totalSelectedPassengers} hành khách)`
                    : 'Chưa chọn tour'}
                </div>
              </div>

              <div className="cart-footer-actions">
                <button
                  type="button"
                  className="btn btn-primary cart-pay-now-btn"
                  disabled={!selectedItem || actionLoading}
                  onClick={handleProceedToCheckout}
                >
                  <CreditCard size={17} aria-hidden="true" />
                  <span>{actionLoading ? 'Đang xử lý...' : 'Đặt tour ngay'}</span>
                  {!actionLoading && <ArrowRight size={16} aria-hidden="true" />}
                </button>

                <Link to="/tour-trong-nuoc" className="cust-btn-blue-outline">
                  <ArrowLeft size={15} aria-hidden="true" />
                  <span>Tiếp tục xem tour</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default CartPage;
