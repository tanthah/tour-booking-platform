import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './layouts/Header';
import Footer from './layouts/Footer';
import HomePage from './pages/HomePage';
import TourListPage from './pages/TourListPage';
import TourDetailPage from './pages/TourDetailPage';
import PromotionPage from './pages/PromotionPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderDetailPage from './pages/OrderDetailPage';
import UserProfilePage from './pages/UserProfilePage';
import ArticleListPage from './pages/ArticleListPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ReviewsPage from './modules/review/pages/ReviewsPage';
import AboutPage from './modules/support/pages/AboutPage';
import LegalPage from './modules/support/pages/LegalPage';
import FaqPage from './modules/support/pages/FaqPage';
import SupportGuidePage from './modules/support/pages/SupportGuidePage';
import ContactPage from './modules/support/pages/ContactPage';
import JourneyDetail from './modules/journey/pages/JourneyDetail';
import SouvenirCardViewPage from './modules/souvenir/pages/SouvenirCardViewPage';
import AuthModal from './modules/user/components/AuthModal';
import useAuthModal from './modules/user/useAuthModal';
import axiosClient from './config/axiosClient';
import ScrollToTop from './components/common/ScrollToTop';
import { NotificationProvider } from './modules/notification/NotificationContext';
import NotificationToast from './modules/notification/components/NotificationToast';
import { WishlistProvider } from './modules/wishlist/WishlistContext';

import AdminApp from '../admin/App';

/**
 * Root Component App - Quản lý Routing và trạng thái xác thực toàn cục
 */
function App() {
  const { isOpen, currentView, sharedEmail, openModal, closeModal, switchView } = useAuthModal();
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      return null;
    }
  });
  
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axiosClient.get('/settings/public');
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

  // Callback Handler khi đăng nhập thành công
  const handleLoginSuccess = useCallback((data) => {
    // LoginForm truyền vào response.data (là { token, user })
    // vì axiosClient interceptor đã unwrap response.data rồi
    const loggedInUser = data?.user || {};
    setUser(loggedInUser);
    window.dispatchEvent(new Event('cartUpdated'));

    // Chuyển hướng sang trang quản lý nếu là ADMIN hoặc STAFF
    const roleCode = loggedInUser.role?.code?.toLowerCase() || '';
    const isAdmin = (Array.isArray(loggedInUser.roles) && loggedInUser.roles.includes('ADMIN')) || roleCode === 'admin';
    const isStaff = (Array.isArray(loggedInUser.roles) && loggedInUser.roles.includes('STAFF')) || roleCode.includes('staff');

    if (isAdmin || isStaff) {
      window.location.href = '/admin';
    }
  }, []);

  // Callback Handler Đăng xuất
  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.dispatchEvent(new Event('cartUpdated'));
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        {/* Route dành cho Admin */}
        <Route path="/admin/*" element={<AdminApp />} />
        
        {/* Route dành cho Client */}
        <Route path="/*" element={
          <NotificationProvider user={user}>
            <WishlistProvider user={user}>
              <>
                <Header
                  user={user}
                  onOpenLogin={() => openModal('login')}
                  onOpenRegister={() => openModal('register')}
                  onLogout={handleLogout}
                  settings={settings}
                />
                <NotificationToast />
                <div style={{ paddingTop: '102px', minHeight: 'calc(100vh - 350px)' }}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/tour-trong-nuoc" element={<TourListPage categoryType="domestic" />} />
                    <Route path="/tour-trong-nuoc/:region" element={<TourListPage categoryType="domestic" />} />
                    <Route path="/tour-nuoc-ngoai" element={<TourListPage categoryType="international" />} />
                    <Route path="/tour-nuoc-ngoai/:region" element={<TourListPage categoryType="international" />} />
                    <Route path="/tours" element={<TourListPage categoryType="all" />} />
                    <Route path="/uu-dai" element={<PromotionPage />} />
                    <Route path="/khuyen-mai" element={<PromotionPage />} />
                    <Route path="/tin-tuc" element={<ArticleListPage />} />
                    <Route path="/tin-tuc/:slug" element={<ArticleDetailPage />} />
                    <Route path="/reviews" element={<ReviewsPage />} />
                    <Route path="/gioi-thieu" element={<AboutPage />} />
                    <Route path="/dieu-khoan" element={<LegalPage defaultTab="terms" />} />
                    <Route path="/chinh-sach-bao-mat" element={<LegalPage defaultTab="privacy" />} />
                    <Route path="/cau-hoi-thuong-gap" element={<FaqPage />} />
                    <Route path="/ho-tro" element={<SupportGuidePage />} />
                    <Route path="/lien-he" element={<ContactPage settings={settings} />} />
                    <Route path="/tour/:id" element={<TourDetailPage />} />
                    <Route path="/tours/:id" element={<TourDetailPage />} />
                    <Route path="/gio-hang" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/don-hang/:id" element={<OrderDetailPage />} />
                    <Route path="/my-journeys" element={user ? <Navigate to="/ho-so-ca-nhan?tab=journeys" replace /> : <HomePage />} />
                    <Route path="/journey/:journeyId" element={user ? <JourneyDetail /> : <HomePage />} />
                    <Route path="/my-souvenirs" element={user ? <Navigate to="/ho-so-ca-nhan?tab=souvenirs" replace /> : <HomePage />} />
                    <Route path="/account/souvenirs" element={user ? <Navigate to="/ho-so-ca-nhan?tab=souvenirs" replace /> : <HomePage />} />
                    <Route path="/account/souvenirs/:identifier" element={user ? <SouvenirCardViewPage /> : <HomePage />} />
                    <Route path="/ho-so-ca-nhan" element={user ? <UserProfilePage user={user} setUser={setUser} /> : <HomePage />} />
                  </Routes>
                </div>
                <Footer settings={settings} />
              </>
            </WishlistProvider>
          </NotificationProvider>
        } />
      </Routes>

      {/* Auth Modal Popup */}
      <AuthModal
        isOpen={isOpen}
        currentView={currentView}
        sharedEmail={sharedEmail}
        onClose={closeModal}
        onSwitchView={switchView}
        onLoginSuccess={handleLoginSuccess}
      />
    </Router>
  );
}

export default App;
