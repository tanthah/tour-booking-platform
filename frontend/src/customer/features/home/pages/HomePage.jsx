import { useState, useEffect, useMemo } from 'react';
import homeApi from '../api/home.api';
import HeroBanner from '../components/HeroBanner';
import FeaturedDestinations from '../components/FeaturedDestinations';
import FeaturedTours from '../components/FeaturedTours';
import IntroSection from '../components/IntroSection';
import '../../../styles/home.css';

/**
 * HomePage Component - Giao diện Trang Chủ nền tảng Đặt Tour Du Lịch
 */
const HomePage = () => {
  const [banners, setBanners] = useState([]);
  const [featuredDestinations, setFeaturedDestinations] = useState([]);
  const [domesticTours, setDomesticTours] = useState([]);
  const [internationalTours, setInternationalTours] = useState([]);
  const [featuredArticles, setFeaturedArticles] = useState([]);
  const [latestReviews, setLatestReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        setLoading(true);
        const data = await homeApi.fetchHomeData();
        setBanners(data.banners);
        setFeaturedDestinations(data.featuredDestinations);
        setDomesticTours(data.domesticTours);
        setInternationalTours(data.internationalTours);
        setFeaturedArticles(data.featuredArticles);
        setLatestReviews(data.latestReviews);
      } catch (err) {
        console.error('Lỗi tải dữ liệu trang chủ:', err);
      } finally {
        setLoading(false);
      }
    };

    loadHomeData();
  }, []);

  // 03. Tour nổi bật (4 thẻ)
  const featuredTours = useMemo(() => {
    const combined = [...domesticTours, ...internationalTours];
    const unique = Array.from(new Map(combined.map((t) => [t._id || t.id, t])).values());
    const hotFirst = unique.sort((a, b) => Number(Boolean(b.is_hot)) - Number(Boolean(a.is_hot)));
    return hotFirst.slice(0, 4);
  }, [domesticTours, internationalTours]);

  // 04. Ưu đãi đặc biệt (2 thẻ ngang nổi bật)
  const promoTours = useMemo(() => {
    const combined = [...domesticTours, ...internationalTours];
    const unique = Array.from(new Map(combined.map((t) => [t._id || t.id, t])).values());
    const discounted = unique.filter(
      (t) =>
        (typeof t.discount_percent === 'number' && t.discount_percent > 0) ||
        t.is_flash_sale ||
        (typeof t.original_price === 'number' && typeof t.sale_price === 'number' && t.sale_price < t.original_price)
    );
    return (discounted.length > 0 ? discounted : unique).slice(0, 2);
  }, [domesticTours, internationalTours]);

  return (
    <div className="home-page-wrapper">
      <h1 className="cust-sr-only">TourGo — Đặt tour du lịch trong nước và quốc tế</h1>
      <HeroBanner banners={banners} />
      <FeaturedDestinations destinations={featuredDestinations} loading={loading} />
      <FeaturedTours
        featuredTours={featuredTours}
        promoTours={promoTours}
        domesticTours={domesticTours}
        internationalTours={internationalTours}
        loading={loading}
      />
      <IntroSection
        featuredArticles={featuredArticles}
        latestReviews={latestReviews}
        loading={loading}
      />
    </div>
  );
};

export default HomePage;
