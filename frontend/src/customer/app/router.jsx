import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoadingState from '../shared/components/LoadingState';
import HomePage from '../features/home/pages/HomePage';

const TourListPage = lazy(() => import('../features/tours/pages/TourListPage'));
const TourDetailPage = lazy(() => import('../features/tours/pages/TourDetailPage'));
const PromotionPage = lazy(() => import('../features/promotions/pages/PromotionPage'));
const CartPage = lazy(() => import('../features/cart/pages/CartPage'));
const CheckoutPage = lazy(() => import('../features/booking/pages/CheckoutPage'));
const OrderDetailPage = lazy(() => import('../features/orders/pages/OrderDetailPage'));
const ProfilePage = lazy(() => import('../features/profile/pages/ProfilePage'));
const ArticleListPage = lazy(() => import('../features/news/pages/ArticleListPage'));
const ArticleDetailPage = lazy(() => import('../features/news/pages/ArticleDetailPage'));
const ReviewsPage = lazy(() => import('../features/reviews/pages/ReviewsPage'));
const AboutPage = lazy(() => import('../features/support/pages/AboutPage'));
const LegalPage = lazy(() => import('../features/support/pages/LegalPage'));
const FaqPage = lazy(() => import('../features/support/pages/FaqPage'));
const SupportGuidePage = lazy(() => import('../features/support/pages/SupportGuidePage'));
const ContactPage = lazy(() => import('../features/support/pages/ContactPage'));
const JourneyDetail = lazy(() => import('../features/journey/pages/JourneyDetail'));
const SouvenirCardViewPage = lazy(() => import('../features/album/pages/SouvenirCardViewPage'));

export default function CustomerRouter({ user, setUser, settings }) {
  return (
    <Suspense fallback={<LoadingState message="Đang tải trang..." minHeight="50vh" />}>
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
    </Suspense>
  );
}
