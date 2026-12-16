import { StrictMode, useState, useCallback } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import StatusBadge from '../shared/components/StatusBadge';
import LoadingState from '../shared/components/LoadingState';
import EmptyState from '../shared/components/EmptyState';
import ErrorState from '../shared/components/ErrorState';
import ConfirmDialog from '../shared/components/ConfirmDialog';
import CustomerBreadcrumb from '../shared/components/CustomerBreadcrumb';
import FloatingSocialBar from '../layouts/FloatingSocialBar';
import { CustomerFeedbackProvider } from '../shared/context/CustomerFeedbackContext';
import { useCustomerFeedback } from '../shared/hooks/useCustomerFeedback';
import CustomerToastHost from '../shared/components/CustomerToastHost';

const mockNotificationOverride = { current: null };

vi.mock('../features/notifications/hooks/useNotification', () => ({
  useNotification: () => {
    if (mockNotificationOverride.current) {
      return mockNotificationOverride.current;
    }
    return {
      incomingToast: null,
      clearIncomingToast: vi.fn(),
      markAsRead: vi.fn(),
    };
  },
}));

function ToastTriggerHarness() {
  const { showSuccess, showError } = useCustomerFeedback();
  return (
    <div>
      <button type="button" onClick={() => showSuccess('Đã thêm vào giỏ hàng')}>
        Trigger Success
      </button>
      <button type="button" onClick={() => showError('Không thể xử lý yêu cầu')}>
        Trigger Error
      </button>
    </div>
  );
}

describe('Customer shared UI components (v2.0)', () => {
  it('renders StatusBadge with Soft-Pill tone and tag variant', () => {
    const { container } = render(
      <StatusBadge tone="primary" variant="tag">
        Giảm 15%
      </StatusBadge>,
    );
    expect(screen.getByText('Giảm 15%')).toBeInTheDocument();
    const badge = container.querySelector('.cust-badge');
    expect(badge).toHaveClass('cust-badge--primary', 'cust-badge--tag');
  });

  it('renders LoadingState with status role and message', () => {
    render(<LoadingState message="Đang tải danh sách tour..." />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Đang tải danh sách tour...')).toBeInTheDocument();
  });

  it('renders EmptyState with CTA action callback', () => {
    const onAction = vi.fn();
    render(
      <MemoryRouter>
        <EmptyState
          title="Chưa có tour phù hợp"
          description="Thử xóa bộ lọc để xem thêm tour."
          actionLabel="Đặt lại bộ lọc"
          onAction={onAction}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Chưa có tour phù hợp')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại bộ lọc' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders ErrorState with alert role and retry button', () => {
    const onRetry = vi.fn();
    render(
      <MemoryRouter>
        <ErrorState
          title="Lỗi kết nối"
          message="Không thể tải dữ liệu."
          onRetry={onRetry}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders ConfirmDialog inside customer-root portal and handles confirm/cancel', () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        show
        title="Xóa tour khỏi giỏ?"
        description="Hành động này không thể hoàn tác."
        confirmText="Xóa tour"
        cancelText="Giữ lại"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('Xóa tour khỏi giỏ?')).toBeInTheDocument();
    expect(document.querySelector('.modal.customer-root')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Xóa tour' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Giữ lại' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows and dismisses action toasts via CustomerFeedbackProvider + CustomerToastHost', () => {
    render(
      <MemoryRouter>
        <CustomerFeedbackProvider>
          <ToastTriggerHarness />
          <CustomerToastHost />
        </CustomerFeedbackProvider>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Success' }));
    expect(screen.getByText('Đã thêm vào giỏ hàng')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trigger Error' }));
    expect(screen.getByText('Không thể xử lý yêu cầu')).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button', { name: 'Đóng thông báo' });
    fireEvent.click(closeButtons[0]);
    expect(screen.queryByText('Đã thêm vào giỏ hàng')).not.toBeInTheDocument();
  });

  it('auto-dismisses realtime PAYMENT_SUCCESS and action toasts after context updates and navigation in StrictMode', () => {
    vi.useFakeTimers();
    try {
      function RealtimePaymentHarness() {
        const [, setTick] = useState(0);
        const navigate = useNavigate();

        const clearIncomingToast = useCallback(() => {
          if (mockNotificationOverride.current) {
            mockNotificationOverride.current = {
              ...mockNotificationOverride.current,
              incomingToast: null,
            };
            setTick((prev) => prev + 1);
          }
        }, []);

        return (
          <CustomerFeedbackProvider>
            <ToastTriggerHarness />
            <button
              type="button"
              onClick={() => {
                mockNotificationOverride.current = {
                  incomingToast: {
                    _id: 'notif-pay-1',
                    eventType: 'PAYMENT_SUCCESS',
                    title: 'Thanh toán thành công',
                    body: 'Đơn hàng TG-001 đã thanh toán.',
                    link: '/don-hang/123',
                    createdAt: new Date().toISOString(),
                  },
                  clearIncomingToast,
                  markAsRead: vi.fn(),
                };
                setTick((prev) => prev + 1);
                navigate('/don-hang/123');
              }}
            >
              Simulate Payment Success
            </button>
            <CustomerToastHost />
          </CustomerFeedbackProvider>
        );
      }

      render(
        <StrictMode>
          <MemoryRouter initialEntries={['/checkout']}>
            <RealtimePaymentHarness />
          </MemoryRouter>
        </StrictMode>,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Simulate Payment Success' }));
      fireEvent.click(screen.getByRole('button', { name: 'Trigger Success' }));

      expect(screen.getByText('Thanh toán thành công')).toBeInTheDocument();
      expect(screen.getByText('Đã thêm vào giỏ hàng')).toBeInTheDocument();

      // Action toast tự ẩn sau 4000ms, realtime toast vẫn còn trước 4500ms
      act(() => {
        vi.advanceTimersByTime(4100);
      });
      expect(screen.queryByText('Đã thêm vào giỏ hàng')).not.toBeInTheDocument();
      expect(screen.getByText('Thanh toán thành công')).toBeInTheDocument();

      // Realtime toast tự ẩn sau 4500ms dù đã chuyển route
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.queryByText('Thanh toán thành công')).not.toBeInTheDocument();
    } finally {
      mockNotificationOverride.current = null;
      vi.useRealTimers();
    }
  });

  it('renders FloatingSocialBar with Facebook, Hotline, YouTube, and Instagram links', () => {
    render(
      <FloatingSocialBar
        settings={{
          facebook_url: 'https://facebook.com/tourgo',
          youtube_url: 'https://youtube.com/@tourgo',
          instagram_url: 'https://instagram.com/tourgo',
          phone: '0867.208.239',
        }}
      />,
    );

    expect(screen.getByRole('link', { name: 'Facebook' })).toHaveAttribute(
      'href',
      'https://facebook.com/tourgo',
    );
    expect(screen.getByRole('link', { name: /Hotline 0867\.208\.239/ })).toHaveAttribute(
      'href',
      'tel:0867208239',
    );
    expect(screen.getByRole('link', { name: 'YouTube' })).toHaveAttribute(
      'href',
      'https://youtube.com/@tourgo',
    );
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://instagram.com/tourgo',
    );
  });

  it('renders CustomerBreadcrumb with Home link, intermediate links, and current page', () => {
    render(
      <MemoryRouter>
        <CustomerBreadcrumb
          boxed
          items={[
            { label: 'Tin tức du lịch', to: '/tin-tuc' },
            { label: 'Kinh nghiệm du lịch Đà Nẵng' },
          ]}
        />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Điều hướng đường dẫn' });
    expect(nav).toHaveClass('cust-breadcrumb-bar', 'cust-breadcrumb-bar--boxed');
    expect(screen.getByRole('link', { name: 'Trang chủ' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Tin tức du lịch' })).toHaveAttribute('href', '/tin-tuc');
    const current = screen.getByText('Kinh nghiệm du lịch Đà Nẵng');
    expect(current).toHaveAttribute('aria-current', 'page');
  });
});
