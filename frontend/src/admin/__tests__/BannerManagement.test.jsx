import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BannerManagement from '../features/home/pages/BannerManagement';
import { AdminFeedbackProvider } from '../shared/context/AdminFeedbackContext';
import homeApi from '../features/home/api/home.api';

vi.mock('../features/home/api/home.api', () => ({
  default: {
    getBanners: vi.fn(),
    createBanner: vi.fn(),
    updateBanner: vi.fn(),
    deleteBanner: vi.fn(),
    getPageBanners: vi.fn(),
    upsertPageBanner: vi.fn(),
    deletePageBanner: vi.fn(),
  },
}));

vi.mock('../shared/components/ImageUploader', () => ({
  default: ({ value, onChange }) => (
    <div data-testid="mock-image-uploader">
      <span>{value || 'no-image'}</span>
      <button
        type="button"
        onClick={() => onChange('https://res.cloudinary.com/demo/banner-new.jpg', 'tour-booking/banners/new')}
      >
        Chọn ảnh giả lập
      </button>
    </div>
  ),
}));

function renderBannerManagement() {
  return render(
    <MemoryRouter>
      <AdminFeedbackProvider>
        <BannerManagement />
      </AdminFeedbackProvider>
    </MemoryRouter>
  );
}

describe('BannerManagement — Quản lý Banner theo từng trang', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    homeApi.getBanners.mockResolvedValue({
      data: [
        {
          _id: 'hb-1',
          image_url: 'https://res.cloudinary.com/demo/home-1.jpg',
          sort_order: 1,
          is_active: true,
          updated_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    homeApi.getPageBanners.mockResolvedValue({
      data: [
        {
          _id: 'pb-promo',
          page_key: 'promotions',
          image_url: 'https://res.cloudinary.com/demo/promo-1.jpg',
          image_public_id: 'tour-booking/banners/promo1',
          is_active: true,
          updated_at: '2026-12-01T00:00:00Z',
        },
      ],
    });
    homeApi.upsertPageBanner.mockResolvedValue({ data: {} });
    homeApi.deletePageBanner.mockResolvedValue({ data: null });
  });

  it('hiển thị tiêu đề Quản lý Banner và 3 phần theo từng trang', async () => {
    renderBannerManagement();

    expect(screen.getByRole('heading', { name: 'Quản lý Banner' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Trang chủ (Nhiều ảnh)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Ưu đãi / Khuyến mãi (1 ảnh)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tin tức (1 ảnh)' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Thêm Ảnh (1/8)')).toBeInTheDocument();
    });
  });

  it('chuyển sang tab Ưu đãi / Khuyến mãi và lưu cập nhật 1 ảnh banner', async () => {
    renderBannerManagement();

    await waitFor(() => {
      expect(homeApi.getPageBanners).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Ưu đãi / Khuyến mãi (1 ảnh)' }));

    expect(screen.getByText('Banner Trang Ưu đãi / Khuyến mãi')).toBeInTheDocument();
    expect(screen.queryByText(/Thêm Ảnh/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Chọn ảnh giả lập' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu banner' }));

    await waitFor(() => {
      expect(homeApi.upsertPageBanner).toHaveBeenCalledWith('promotions', {
        image_url: 'https://res.cloudinary.com/demo/banner-new.jpg',
        image_public_id: 'tour-booking/banners/new',
        is_active: true,
      });
    });
  });

  it('chuyển sang tab Tin tức hiển thị phần cấu hình 1 ảnh riêng cho trang Tin tức', async () => {
    renderBannerManagement();

    await waitFor(() => {
      expect(homeApi.getPageBanners).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Tin tức (1 ảnh)' }));

    expect(screen.getAllByText('Banner Trang Tin tức').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('/tin-tuc')).toBeInTheDocument();
    expect(screen.getByText('Chưa cấu hình (dùng mặc định)')).toBeInTheDocument();
  });
});
