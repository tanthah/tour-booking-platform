import { useState, useEffect, useCallback } from 'react';
import Header from '../layouts/Header';
import Footer from '../layouts/Footer';
import AuthModal from '../modules/user/components/AuthModal';
import useAuthModal from '../modules/user/useAuthModal';
import apiClient from '../shared/lib/api-client';
import ScrollToTop from '../shared/components/ScrollToTop';
import NotificationToast from '../features/notifications/components/NotificationToast';
import CustomerProviders from './providers';
import CustomerRouter from './router';
import {
  getCustomerUser,
  clearCustomerSession,
  isAdminEligibleUser,
} from '../shared/constants/storageKeys';
import '../styles/index.css';

/**
 * Root Component của phân hệ Khách hàng (tách biệt hoàn toàn khỏi AdminApp).
 */
export default function CustomerApp() {
  const { isOpen, currentView, sharedEmail, openModal, closeModal, switchView } = useAuthModal();
  const [user, setUser] = useState(() => getCustomerUser());
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await apiClient.get('/settings/public');
        setSettings(res.data);
      } catch (error) {
        console.error('Không thể tải cài đặt:', error);
      }
    };
    fetchSettings();
  }, []);

  useEffect(() => {
    const openLoginModal = () => openModal('login');
    window.addEventListener('tourgo:open-login', openLoginModal);
    return () => window.removeEventListener('tourgo:open-login', openLoginModal);
  }, [openModal]);

  // Callback khi đăng nhập thành công
  const handleLoginSuccess = useCallback((data) => {
    const loggedInUser = data?.user || {};

    // Tài khoản quản trị/nhân viên đã lưu riêng vào tourgo_admin_* ở LoginForm -> chuyển sang /admin
    if (isAdminEligibleUser(loggedInUser)) {
      window.location.href = '/admin';
      return;
    }

    setUser(loggedInUser);
    window.dispatchEvent(new Event('cartUpdated'));
  }, []);

  // Callback đăng xuất Khách hàng (chỉ xóa khóa tourgo_customer_*, không làm rớt phiên Admin)
  const handleLogout = useCallback(() => {
    clearCustomerSession();
    setUser(null);
    window.dispatchEvent(new Event('cartUpdated'));
  }, []);

  return (
    <>
      <ScrollToTop />
      <CustomerProviders user={user}>
        <Header
          user={user}
          onOpenLogin={() => openModal('login')}
          onOpenRegister={() => openModal('register')}
          onLogout={handleLogout}
          settings={settings}
        />
        <NotificationToast />
        <div style={{ paddingTop: '102px', minHeight: 'calc(100vh - 350px)' }}>
          <CustomerRouter user={user} setUser={setUser} settings={settings} />
        </div>
        <Footer settings={settings} />
      </CustomerProviders>

      <AuthModal
        isOpen={isOpen}
        currentView={currentView}
        sharedEmail={sharedEmail}
        onClose={closeModal}
        onSwitchView={switchView}
        onLoginSuccess={handleLoginSuccess}
      />
    </>
  );
}
