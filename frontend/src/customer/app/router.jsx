import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from '../features/home/pages/HomePage';
import TourListPage from '../features/tours/pages/TourListPage';
import TourDetailPage from '../features/tours/pages/TourDetailPage';
import PromotionPage from '../features/promotions/pages/PromotionPage';
import CartPage from '../features/cart/pages/CartPage';
import CheckoutPage from '../features/booking/pages/CheckoutPage';
import OrderDetailPage from '../features/orders/pages/OrderDetailPage';
import ProfilePage from '../features/profile/pages/ProfilePage';
import ArticleListPage from '../features/news/pages/ArticleListPage';
import ArticleDetailPage from '../features/news/pages/ArticleDetailPage';
import ReviewsPage from '../features/reviews/pages/ReviewsPage';
import AboutPage from '../features/support/pages/AboutPage';
import LegalPage from '../features/support/pages/LegalPage';
import FaqPage from '../features/support/pages/FaqPage';
import SupportGuidePage from '../features/support/pages/SupportGuidePage';
import ContactPage from '../features/support/pages/ContactPage';
import JourneyDetail from '../features/journey/pages/JourneyDetail';
import SouvenirCardViewPage from '../features/album/pages/SouvenirCardViewPage';

export default function CustomerRouter({ user, setUser, settings }) {
  return (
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
      <Route path="/cau-hoi-thuong-gap" element={<FaqPage settings={settings} />} />
      <Route path="/ho-tro" element={<SupportGuidePage settings={settings} />} />
      <Route path="/lien-he" element={<ContactPage settings={settings} />} />
      <Route path="/tour/:id" element={<TourDetailPage settings={settings} />} />
      <Route path="/tours/:id" element={<TourDetailPage settings={settings} />} />
      <Route path="/gio-hang" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/don-hang/:id" element={<OrderDetailPage />} />
      <Route
        path="/my-journeys"
        element={user ? <Navigate to="/ho-so-ca-nhan?tab=journeys" replace /> : <HomePage />}
      />
      <Route path="/journey/:journeyId" element={user ? <JourneyDetail /> : <HomePage />} />
      <Route
        path="/my-souvenirs"
        element={user ? <Navigate to="/ho-so-ca-nhan?tab=souvenirs" replace /> : <HomePage />}
      />
      <Route
        path="/account/souvenirs"
        element={user ? <Navigate to="/ho-so-ca-nhan?tab=souvenirs" replace /> : <HomePage />}
      />
      <Route
        path="/account/souvenirs/:identifier"
        element={user ? <SouvenirCardViewPage /> : <HomePage />}
      />
      <Route
        path="/ho-so-ca-nhan"
        element={user ? <ProfilePage user={user} setUser={setUser} /> : <HomePage />}
      />
    </Routes>
  );
}
