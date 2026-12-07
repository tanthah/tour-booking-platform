import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Landmark,
  MapPin,
  Plane,
  Sun,
} from 'lucide-react';
import LoadingState from '../../../shared/components/LoadingState';
import SectionHeader from './SectionHeader';

const DESTINATION_ICONS = [Compass, Landmark, Plane, Building2, Sun, Globe];

/**
 * Xác định đường dẫn điều hướng khi người dùng click vào thẻ điểm đến
 */
function buildDestinationTargetUrl(item) {
  if (!item) return '/tours';

  if (item.link_type === 'CATEGORY') {
    const cat = item.category_ref;
    if (!cat || typeof cat !== 'object') return '/tours';
    const code = cat.code?.toUpperCase();
    const parentCode = cat.parent_id?.code?.toUpperCase();

    if (code === 'DOMESTIC') return '/tour-trong-nuoc';
    if (code === 'INTERNATIONAL') return '/tour-nuoc-ngoai';
    if (parentCode === 'DOMESTIC') return `/tour-trong-nuoc/${cat.slug}?category_id=${cat._id}`;
    if (parentCode === 'INTERNATIONAL') return `/tour-nuoc-ngoai/${cat.slug}?category_id=${cat._id}`;
    return `/tours?category_id=${cat._id}`;
  }

  if (item.link_type === 'DESTINATION') {
    return `/tours?search=${encodeURIComponent(item.link_value || '')}`;
  }

  return item.link_value || '/tours';
}

/**
 * FeaturedDestinations - Thanh danh mục điểm đến nổi bật ngay dưới Banner Trang Chủ
 */
const FeaturedDestinations = ({ destinations = [], loading = false }) => {
  const destTrackRef = useRef(null);
  const [destScrollState, setDestScrollState] = useState({ canPrev: false, canNext: false });

  const destinationCards = useMemo(
    () =>
      destinations.slice(0, 10).map((item, idx) => ({
        key: item._id || idx,
        title: item.title,
        subtitle: item.subtitle,
        to: buildDestinationTargetUrl(item),
        image: item.image_url,
        Icon: DESTINATION_ICONS[idx % DESTINATION_ICONS.length],
      })),
    [destinations]
  );

  const updateDestScrollState = useCallback(() => {
    const el = destTrackRef.current;
    if (!el) {
      setDestScrollState({ canPrev: false, canNext: false });
      return;
    }
    const canPrev = el.scrollLeft > 4;
    const canNext = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setDestScrollState((prev) =>
      prev.canPrev === canPrev && prev.canNext === canNext ? prev : { canPrev, canNext }
    );
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateDestScrollState);
    window.addEventListener('resize', updateDestScrollState);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateDestScrollState);
    };
  }, [destinationCards.length, updateDestScrollState]);

  const handleScrollDestinations = (direction) => {
    const el = destTrackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction === 'prev' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section className="home-section pt-4">
      <Container>
        <SectionHeader
          icon={<MapPin size={20} />}
          iconTone="orange"
          title="Khám phá điểm đến"
          subtitle="Chọn ngay những địa danh du lịch nổi bật trong nước và quốc tế"
        />

        {loading ? (
          <LoadingState message="Đang tải điểm đến..." minHeight="140px" />
        ) : destinationCards.length > 0 ? (
          <div className="home-category-carousel">
            {destScrollState.canPrev && (
              <button
                type="button"
                className="home-category-nav-btn is-prev"
                onClick={() => handleScrollDestinations('prev')}
                aria-label="Cuộn điểm đến sang trái"
              >
                <ChevronLeft size={18} />
              </button>
            )}

            <div
              ref={destTrackRef}
              className="home-category-track"
              onScroll={updateDestScrollState}
            >
              {destinationCards.map((cat) => {
                const IconComp = cat.Icon;
                return (
                  <Link key={cat.key} to={cat.to} className="home-category-card">
                    <div className="home-category-img-wrap">
                      <img src={cat.image} alt={cat.title} loading="lazy" />
                    </div>
                    <div className="home-category-body">
                      <div className="home-category-info">
                        <span className="home-category-icon">
                          <IconComp size={16} />
                        </span>
                        <div className="min-w-0">
                          <div className="home-category-title">{cat.title}</div>
                          {cat.subtitle && <div className="home-category-sub">{cat.subtitle}</div>}
                        </div>
                      </div>
                      <ArrowRight size={15} className="home-category-arrow" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {destScrollState.canNext && (
              <button
                type="button"
                className="home-category-nav-btn is-next"
                onClick={() => handleScrollDestinations('next')}
                aria-label="Cuộn điểm đến sang phải"
              >
                <ChevronRight size={18} />
              </button>
            )}
          </div>
        ) : (
          <div className="home-empty-state">Chưa có danh mục điểm đến nào.</div>
        )}
      </Container>
    </section>
  );
};

export default FeaturedDestinations;
