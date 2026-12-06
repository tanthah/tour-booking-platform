import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  AdminErrorBoundary,
  AdminToastHost,
  ErrorState,
  GlobalAlert,
} from '../shared/components';
import { AdminFeedbackProvider } from '../shared/context/AdminFeedbackContext';
import { useAdminFeedback } from '../shared/hooks/useAdminFeedback';

function CrashComponent({ shouldThrow = true }) {
  if (shouldThrow) {
    throw new Error('Render crash test');
  }
  return <div>Nội dung an toàn</div>;
}

function ToastTrigger() {
  const { showSuccess, showError } = useAdminFeedback();
  return (
    <div>
      <button type="button" onClick={() => showSuccess('Đã lưu thành công')}>
        Success Toast
      </button>
      <button type="button" onClick={() => showError('Không thể cập nhật')}>
        Error Toast
      </button>
    </div>
  );
}

describe('AdminErrorBoundary, States & Feedback Toast', () => {
  it('catches render errors and allows reset via resetKey change', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();

    const { rerender } = render(
      <AdminErrorBoundary resetKey="/admin/tours" onError={onError}>
        <CrashComponent shouldThrow={true} />
      </AdminErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Trang gặp sự cố hiển thị');
    expect(onError).toHaveBeenCalledTimes(1);

    rerender(
      <AdminErrorBoundary resetKey="/admin/orders" onError={onError}>
        <CrashComponent shouldThrow={false} />
      </AdminErrorBoundary>
    );

    expect(screen.getByText('Nội dung an toàn')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('renders ErrorState retry button and GlobalAlert close action', () => {
    const onRetry = vi.fn();
    const onClose = vi.fn();

    render(
      <>
        <ErrorState error={{ isNetworkError: true }} onRetry={onRetry} />
        <GlobalAlert variant="warning" message="Tải lại thất bại" onClose={onClose} />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows success and error toasts through AdminFeedbackProvider + AdminToastHost without duplicating', () => {
    render(
      <MemoryRouter>
        <AdminFeedbackProvider>
          <ToastTrigger />
          <AdminToastHost />
        </AdminFeedbackProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Success Toast' }));
    // Nhấn lặp trong cửa sổ chống trùng lặp (1.5s) chỉ hiển thị 1 toast
    fireEvent.click(screen.getByRole('button', { name: 'Success Toast' }));
    expect(screen.getAllByText('Đã lưu thành công')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Error Toast' }));
    expect(screen.getByText('Không thể cập nhật')).toBeInTheDocument();
  });
});
