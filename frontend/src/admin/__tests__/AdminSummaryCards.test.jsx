import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Map, CheckCircle, Clock, XCircle } from 'lucide-react';
import { AdminSummaryCards } from '../shared/components';

describe('AdminSummaryCards', () => {
  it('renders cards with vi-VN formatted numbers, subtext, and grid class matching columns', () => {
    const { container } = render(
      <AdminSummaryCards
        items={[
          { key: 'total', label: 'Tổng số Tour', value: 1250, subtext: '4 tour nổi bật', icon: Map, tone: 'primary' },
          { key: 'active', label: 'Đang hoạt động', value: 1100, icon: CheckCircle, tone: 'success' },
          { key: 'draft', label: 'Bản nháp', value: 100, icon: Clock, tone: 'warning' },
          { key: 'inactive', label: 'Ngừng hoạt động', value: 50, icon: XCircle, tone: 'danger' },
        ]}
      />
    );

    const section = screen.getByRole('region', { name: 'Thống kê tổng quan' });
    expect(section).toHaveClass('admin-summary-cards', 'admin-grid-4');
    expect(screen.getByText('Tổng số Tour')).toBeInTheDocument();
    expect(screen.getByText((1250).toLocaleString('vi-VN'))).toBeInTheDocument();
    expect(screen.getByText('4 tour nổi bật')).toBeInTheDocument();
    expect(container.querySelectorAll('.admin-stat-card')).toHaveLength(4);
  });

  it('supports 3-column layout, purple tone, formatted string values, and hidden items', () => {
    const { container } = render(
      <AdminSummaryCards
        items={[
          { key: 'a', label: 'Tổng danh mục', value: 12, tone: 'primary' },
          { key: 'b', label: 'Trưởng phòng', value: 4, tone: 'purple' },
          { key: 'c', label: 'Tổng tiền', value: '15.000.000 đ', tone: 'success' },
          { key: 'd', label: 'Ẩn', value: 99, hidden: true },
        ]}
      />
    );

    const section = screen.getByRole('region', { name: 'Thống kê tổng quan' });
    expect(section).toHaveClass('admin-grid-3');
    expect(screen.getByText('15.000.000 đ')).toBeInTheDocument();
    expect(screen.queryByText('Ẩn')).not.toBeInTheDocument();
    expect(container.querySelectorAll('.admin-stat-card')).toHaveLength(3);
  });

  it('supports click-to-filter with active state and aria-pressed', () => {
    const onFilterActive = vi.fn();
    render(
      <AdminSummaryCards
        items={[
          { key: 'all', label: 'Tất cả', value: 10, active: false, onClick: vi.fn() },
          { key: 'active', label: 'Hoạt động', value: 8, active: true, onClick: onFilterActive },
        ]}
      />
    );

    const activeBtn = screen.getByRole('button', { name: /Hoạt động/i });
    expect(activeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(activeBtn).toHaveClass('is-clickable', 'is-active');
    fireEvent.click(activeBtn);
    expect(onFilterActive).toHaveBeenCalledTimes(1);
  });

  it('renders em-dash placeholder while loading null/undefined values and returns null when empty', () => {
    const { rerender, container } = render(
      <AdminSummaryCards
        loading
        items={[
          { key: 'a', label: 'Đang tải', value: null },
          { key: 'b', label: 'Đã có', value: 5 },
        ]}
      />
    );

    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();

    rerender(<AdminSummaryCards items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
