import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { SharedToastHost, useToastQueue } from '../components/toast';
import {
  isNotificationSoundEnabled,
  setNotificationSoundEnabled,
  playNotificationSound,
  resetSoundThrottleForTest,
} from '../components/toast/toastSound';

function QueueHarness({ maxStack = 3 }) {
  const { items, enqueueToast, dismissToast, pauseToast, resumeToast } = useToastQueue({ maxStack });

  return (
    <div>
      <button
        type="button"
        onClick={() =>
          enqueueToast({
            id: 'persistent-err',
            source: 'action',
            variant: 'danger',
            title: 'Lỗi nghiêm trọng',
            message: 'Không tự ẩn',
            duration: 0,
          })
        }
      >
        Add Persistent Error
      </button>
      <button
        type="button"
        onClick={() => {
          const idx = items.length + 1;
          enqueueToast({
            id: `info-${idx}-${Math.random()}`,
            source: 'action',
            variant: 'info',
            title: `Info ${idx}`,
            message: `Message ${idx}`,
            duration: 4000,
          });
        }}
      >
        Add Info
      </button>
      <button
        type="button"
        onClick={() => {
          for (let i = 1; i <= 5; i++) {
            enqueueToast({
              id: `rt-${i}`,
              source: 'realtime',
              variant: 'accent',
              badgeLabel: 'Cập nhật mới',
              title: `Realtime ${i}`,
              message: `Body ${i}`,
              duration: 4500,
            });
          }
        }}
      >
        Burst Realtime
      </button>
      <button
        type="button"
        onClick={() =>
          enqueueToast({
            id: 'dup-1',
            dedupeKey: 'same-key',
            source: 'realtime',
            variant: 'info',
            title: 'Dedupe Item',
            message: 'Only once',
            duration: 4500,
          })
        }
      >
        Add Dedupe
      </button>
      <SharedToastHost
        items={items}
        onDismiss={dismissToast}
        onPause={pauseToast}
        onResume={resumeToast}
      />
    </div>
  );
}

describe('Shared Toast Queue & Presentation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    resetSoundThrottleForTest();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('preserves persistent (duration = 0) error toasts when stack overflows', () => {
    render(<QueueHarness maxStack={2} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Persistent Error' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Info' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Info' }));

    // Lỗi bền vững phải vẫn còn trên màn hình, chỉ toast auto-hide cũ bị đẩy ra
    expect(screen.getByText('Lỗi nghiêm trọng')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Lỗi nghiêm trọng');
  });

  it('deduplicates toasts with the same id/dedupeKey', () => {
    render(<QueueHarness maxStack={4} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Dedupe' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Dedupe' }));

    expect(screen.getAllByText('Dedupe Item')).toHaveLength(1);
  });

  it('coalesces burst (>3 realtime toasts in 2s) into a summary toast', () => {
    render(<QueueHarness maxStack={4} />);

    fireEvent.click(screen.getByRole('button', { name: 'Burst Realtime' }));
    expect(screen.getByText(/Bạn có \d+ thông báo mới/)).toBeInTheDocument();
  });

  it('pauses auto-dismiss timer on hover/focus and resumes on leave/blur', () => {
    render(<QueueHarness maxStack={4} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Info' }));
    const toast = screen.getByRole('status');

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    // Đang hover nên không được tự ẩn
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('dismisses toast on Escape key and handles sound preferences safely', () => {
    render(<QueueHarness maxStack={4} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Info' }));
    const toast = screen.getByRole('status');
    fireEvent.keyDown(toast, { key: 'Escape' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // Customer mặc định bật, Admin mặc định tắt
    expect(isNotificationSoundEnabled('customer')).toBe(true);
    expect(isNotificationSoundEnabled('admin')).toBe(false);

    setNotificationSoundEnabled('admin', true);
    expect(isNotificationSoundEnabled('admin')).toBe(true);

    // Không ném lỗi khi Audio bị chặn hoặc chưa tồn tại
    expect(() => playNotificationSound('customer')).not.toThrow();
  });
});
