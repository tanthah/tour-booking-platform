import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PromotionPage from '../features/promotions/pages/PromotionPage';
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

function makeDiscountTours(count, category = 'DOMESTIC') {
  return Array.from({ length: count }, (_, idx) => {
    const num = idx + 1;
    return {
      _id: `tour-${category}-${num}`,
      title: `Tour ưu đãi ${category} ${num}`,
      category,
      destination_location: 'Đà Nẵng',
      duration: '3N2Đ',
      original_price: 5000000,
      sale_price: 4000000,
      discount_percent: 20,
      remaining_slots: 10,
    };
  });
}

describe('PromotionPage load-more & TourCard display', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows initial 8 discounted tours and reveals more on clicking Xem thêm tour', async () => {
    const mockTours = [
      ...makeDiscountTours(10, 'DOMESTIC'),
      ...makeDiscountTours(1, 'INTERNATIONAL'),
    ];
    axiosClient.get.mockResolvedValue({ data: { tours: mockTours } });

    render(
      <MemoryRouter>
        <PromotionPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Tour ưu đãi DOMESTIC 1')).toBeInTheDocument();
    });

    // Ban đầu chỉ hiển thị 8 tour
    expect(screen.getAllByText(/Tour ưu đãi /)).toHaveLength(8);
    expect(screen.queryByText('Tour ưu đãi DOMESTIC 9')).not.toBeInTheDocument();

    // Nút Xem thêm tour hiển thị số tour còn lại (11 - 8 = 3)
    const loadMoreBtn = screen.getByRole('button', { name: /Xem thêm tour/i });
    expect(loadMoreBtn).toHaveTextContent('(còn 3 tour)');

    fireEvent.click(loadMoreBtn);

    // Sau khi bấm xem thêm, hiển thị đủ 11 tour và ẩn nút
    expect(screen.getAllByText(/Tour ưu đãi /)).toHaveLength(11);
    expect(screen.getByText('Tour ưu đãi DOMESTIC 9')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Xem thêm tour/i })).not.toBeInTheDocument();

    // Khi chuyển danh mục, số lượng hiển thị reset về tối đa 8 tour
    fireEvent.click(screen.getByRole('button', { name: 'Tour trong nước' }));
    expect(screen.getAllByText(/Tour ưu đãi DOMESTIC/)).toHaveLength(8);
    expect(screen.getByRole('button', { name: /Xem thêm tour/i })).toHaveTextContent('(còn 2 tour)');
  });
});
