import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfirmDialog, GlobalAlert, PromptDialog, ReasonDialog } from '../shared/components';

describe('ConfirmDialog, PromptDialog & ReasonDialog', () => {
  it('enforces minLength=10 for RBAC BR-12 ReasonDialog and submits valid reason', () => {
    const onConfirm = vi.fn();
    render(
      <ReasonDialog
        show={true}
        title="Chỉ định Trưởng phòng"
        minLength={10}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Ngắn quá' } });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('tối thiểu 10 ký tự');

    fireEvent.change(textarea, {
      target: { value: 'Bổ nhiệm Trưởng phòng phụ trách nghiệp vụ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledWith('Bổ nhiệm Trưởng phòng phụ trách nghiệp vụ');
  });

  it('allows non-RBAC ReasonDialog with default minLength=1', () => {
    const onConfirm = vi.fn();
    render(
      <ReasonDialog
        show={true}
        title="Hủy hành trình"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Mưa bão' } });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledWith('Mưa bão');
  });

  it('supports optional PromptDialog and date inputType', () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <PromptDialog
        show={true}
        title="Mã giao dịch hoàn tiền"
        label="Mã giao dịch"
        required={false}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(onConfirm).toHaveBeenCalledWith('');

    rerender(
      <PromptDialog
        show={true}
        title="Gia hạn thanh toán"
        label="Hạn mới"
        inputType="date"
        required={true}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );
    const dateInput = screen.getByLabelText(/Hạn mới/);
    expect(dateInput).toHaveAttribute('type', 'date');
  });

  it('disables buttons when ConfirmDialog is loading', () => {
    render(
      <ConfirmDialog
        show={true}
        title="Xóa Tour"
        description="Bạn có chắc chắn?"
        loading={true}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeDisabled();
  });

  it('supports legacy message/onCancel props on ConfirmDialog and error/onDismiss on GlobalAlert', () => {
    const onCancel = vi.fn();
    const onDismiss = vi.fn();

    render(
      <div>
        <ConfirmDialog
          show={true}
          title="Xác nhận duyệt"
          message="Xác nhận duyệt thiệp điện tử?"
          onCancel={onCancel}
          onConfirm={vi.fn()}
        />
        <GlobalAlert
          variant="error"
          message="Có lỗi xảy ra"
          onDismiss={onDismiss}
        />
      </div>
    );

    expect(screen.getByText('Xác nhận duyệt thiệp điện tử?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('alert')).toHaveTextContent('Có lỗi xảy ra');
    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders ConfirmDialog with wider confirm layout and highlights percentages and VND amounts', () => {
    render(
      <ConfirmDialog
        show={true}
        title="Phê duyệt hủy tour"
        message="Phê duyệt hủy đơn hàng này với phí 3% (hoàn 2.885.750 đ)? Chỗ ngồi sẽ được giải phóng ngay."
        confirmText="Phê duyệt hủy"
        variant="primary"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('admin-root', 'admin-modal', 'admin-confirm-modal');
    expect(dialog.querySelector('.admin-confirm-modal-dialog')).not.toBeNull();
    expect(dialog.querySelector('.modal-sm')).toBeNull();

    const highlights = Array.from(dialog.querySelectorAll('.admin-dialog-highlight')).map(
      (el) => el.textContent
    );
    expect(highlights).toEqual(['3%', '2.885.750 đ']);
  });
});
