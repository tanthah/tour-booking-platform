import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PromotionPage from '../features/promotions/pages/PromotionPage';
import ArticleListPage from '../features/news/pages/ArticleListPage';
import axiosClient from '../shared/lib/api-client';

vi.mock('../shared/lib/api-client', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('../features/promotions/components/CouponSection', () => ({
  default: () => <div data-testid="mock-coupon-section" />,
}));

vi.mock('../features/wishlist/components/FavoriteButton', () => ({
  default: () => <button type="button" aria-label="Yêu thích" />,
}));

describe('Customer Page Banners (Ưu đãi / Khuyến mãi & Tin tức)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('PromotionPage nạp banner từ /page-banners/public/promotions và giữ class kích thước chuẩn', async () => {
    axiosClient.get.mockImplementation((url) => {
      if (url === '/page-banners/public/promotions') {
        return Promise.resolve({
          data: {
            page_key: 'promotions',
            image_url: 'https://res.cloudinary.com/demo/custom-promo-banner.jpg',
          },
        });
      }
      return Promise.resolve({ data: { tours: [] } });
    });

    const { container } = render(
      <MemoryRouter>
        <PromotionPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Chương trình ưu đãi đặc biệt' })).toBeInTheDocument();

    const bannerSection = container.querySelector('.customer-boxed-banner.customer-page-hero-banner');
    expect(bannerSection).not.toBeNull();

    await waitFor(() => {
      expect(bannerSection.style.backgroundImage).toContain(
        'https://res.cloudinary.com/demo/custom-promo-banner.jpg'
      );
    });
  });

  it('ArticleListPage nạp banner từ /page-banners/public/news và giữ nguyên nội dung + thanh tìm kiếm', async () => {
    axiosClient.get.mockImplementation((url) => {
      if (url === '/page-banners/public/news') {
        return Promise.resolve({
          data: {
            page_key: 'news',
            image_url: 'https://res.cloudinary.com/demo/custom-news-banner.jpg',
          },
        });
      }
      if (url === '/articles/categories' || url === '/articles/featured') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: { articles: [], pagination: { page: 1, limit: 9, total: 0, totalPages: 1 } } });
    });

    const { container } = render(
      <MemoryRouter>
        <ArticleListPage />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Khám phá & trải nghiệm cùng TourGo' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Tìm kiếm bài viết, cẩm nang, điểm đến...')).toBeInTheDocument();

    const bannerDiv = container.querySelector('.customer-boxed-banner.customer-page-hero-banner');
    expect(bannerDiv).not.toBeNull();

    await waitFor(() => {
      expect(bannerDiv.style.backgroundImage).toContain(
        'https://res.cloudinary.com/demo/custom-news-banner.jpg'
      );
    });
  });
});
