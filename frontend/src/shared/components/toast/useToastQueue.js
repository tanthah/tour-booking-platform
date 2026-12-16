import { useState, useCallback, useRef, useEffect } from 'react';

const DEFAULT_BURST_WINDOW_MS = 2000;
const DEFAULT_BURST_THRESHOLD = 3;
const SUMMARY_TOAST_ID = 'tg-realtime-burst-summary';

/**
 * Hàng đợi Toast dùng chung cho cả Customer và Admin.
 * - Sở hữu queue, bộ đếm thời gian tự ẩn có hỗ trợ pause/resume.
 * - Dedupe theo `dedupeKey || id`.
 * - Bảo toàn toast bền vững (`duration === 0`) khi vượt `maxStack` (ưu tiên đẩy toast tự ẩn cũ nhất).
 * - Gộp khi dồn dập: > 3 toast realtime trong 2 giây → gộp thành 1 toast "Bạn có N thông báo mới".
 */
export function useToastQueue({
  maxStack = 4,
  burstWindowMs = DEFAULT_BURST_WINDOW_MS,
  burstThreshold = DEFAULT_BURST_THRESHOLD,
  onBurstSummaryClick,
} = {}) {
  const [items, setItems] = useState([]);
  const itemsRef = useRef([]);

  // Lưu metadata timer theo id: { timerId, remaining, startedAt, paused, item }
  const timersRef = useRef(new Map());
  // Lưu dấu thời gian của các toast realtime gần nhất để phát hiện burst
  const realtimeBurstRef = useRef({ timestamps: [], coalescedCount: 0 });
  const onBurstClickRef = useRef(onBurstSummaryClick);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    onBurstClickRef.current = onBurstSummaryClick;
  }, [onBurstSummaryClick]);

  const clearTimer = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (entry?.timerId) {
      window.clearTimeout(entry.timerId);
    }
    timersRef.current.delete(id);
  }, []);

  const removeToast = useCallback(
    (id, reason = 'dismiss') => {
      const entry = timersRef.current.get(id);
      const target = itemsRef.current.find((t) => t.id === id) || entry?.item;
      clearTimer(id);

      setItems((prev) => prev.filter((t) => t.id !== id));

      if (target) {
        if (reason === 'expire') {
          target.onExpire?.(target);
        } else if (reason === 'dismiss') {
          target.onDismiss?.(target);
        }
      }
    },
    [clearTimer]
  );

  const scheduleTimer = useCallback(
    (item) => {
      clearTimer(item.id);
      const duration = typeof item.duration === 'number' ? item.duration : 4500;
      if (duration <= 0) return;

      const startedAt = Date.now();
      const timerId = window.setTimeout(() => {
        removeToast(item.id, 'expire');
      }, duration);

      timersRef.current.set(item.id, {
        timerId,
        remaining: duration,
        startedAt,
        paused: false,
        item,
      });
    },
    [clearTimer, removeToast]
  );

  const pauseToast = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (!entry || entry.paused) return;
    if (entry.timerId) {
      window.clearTimeout(entry.timerId);
      entry.timerId = null;
    }
    const elapsed = Date.now() - entry.startedAt;
    entry.remaining = Math.max(0, entry.remaining - elapsed);
    entry.paused = true;
  }, []);

  const resumeToast = useCallback(
    (id) => {
      const entry = timersRef.current.get(id);
      if (!entry || !entry.paused) return;
      entry.paused = false;
      if (entry.remaining <= 0) {
        removeToast(id, 'expire');
        return;
      }
      entry.startedAt = Date.now();
      entry.timerId = window.setTimeout(() => {
        removeToast(id, 'expire');
      }, entry.remaining);
    },
    [removeToast]
  );

  const enqueueToast = useCallback(
    (rawToast) => {
      if (!rawToast || !rawToast.id) return null;

      const isRealtime = rawToast.source === 'realtime';
      const now = Date.now();

      // Kiểm tra dồn dập (burst) cho toast realtime
      if (isRealtime) {
        const recent = realtimeBurstRef.current.timestamps.filter(
          (ts) => now - ts <= burstWindowMs
        );
        recent.push(now);
        realtimeBurstRef.current.timestamps = recent;

        if (recent.length > burstThreshold) {
          const totalCoalesced =
            realtimeBurstRef.current.coalescedCount > 0
              ? realtimeBurstRef.current.coalescedCount + 1
              : 2;
          realtimeBurstRef.current.coalescedCount = totalCoalesced;

          const summaryItem = {
            id: SUMMARY_TOAST_ID,
            dedupeKey: SUMMARY_TOAST_ID,
            source: 'realtime',
            variant: 'accent',
            badgeLabel: 'Cập nhật mới',
            title: `Bạn có ${totalCoalesced} thông báo mới`,
            message: 'Nhấn để mở danh sách thông báo và xem chi tiết.',
            timeText: 'Vừa xong',
            icon: rawToast.icon,
            actionLabel: 'Xem thông báo',
            duration: typeof rawToast.duration === 'number' ? rawToast.duration : 4500,
            onClick: () => {
              onBurstClickRef.current?.();
              removeToast(SUMMARY_TOAST_ID, 'click');
            },
            onDismiss: () => {
              realtimeBurstRef.current.coalescedCount = 0;
            },
            onExpire: () => {
              realtimeBurstRef.current.coalescedCount = 0;
            },
          };

          setItems((prev) => {
            const withoutSummary = prev.filter((t) => t.id !== SUMMARY_TOAST_ID);
            const next = [...withoutSummary, summaryItem];
            if (next.length > maxStack) {
              const evictIdx = next.findIndex((t) => t.duration > 0 && t.id !== SUMMARY_TOAST_ID);
              const idxToDrop = evictIdx !== -1 ? evictIdx : 0;
              next.splice(idxToDrop, 1);
            }
            return next;
          });

          scheduleTimer(summaryItem);
          return SUMMARY_TOAST_ID;
        } else {
          realtimeBurstRef.current.coalescedCount = 0;
        }
      }

      const dedupeKey = rawToast.dedupeKey || rawToast.id;
      const normalized = {
        ...rawToast,
        dedupeKey,
        duration: typeof rawToast.duration === 'number' ? rawToast.duration : 4500,
      };

      setItems((prev) => {
        if (prev.some((t) => t.id === normalized.id || t.dedupeKey === dedupeKey)) {
          return prev;
        }
        const next = [...prev, normalized];
        while (next.length > maxStack) {
          // Ưu tiên đẩy toast tự ẩn (duration > 0) cũ nhất; chỉ đẩy toast bền vững nếu tất cả đều bền vững
          const autoHideIdx = next.findIndex((t) => t.duration > 0 && t.id !== normalized.id);
          const dropIdx = autoHideIdx !== -1 ? autoHideIdx : 0;
          next.splice(dropIdx, 1);
        }
        return next;
      });

      return normalized.id;
    },
    [burstThreshold, burstWindowMs, maxStack, removeToast, scheduleTimer]
  );

  const dismissToast = useCallback(
    (id) => {
      removeToast(id, 'dismiss');
    },
    [removeToast]
  );

  const dismissToastSilent = useCallback(
    (id) => {
      removeToast(id, 'silent');
    },
    [removeToast]
  );

  const clearAllToasts = useCallback(() => {
    for (const entry of timersRef.current.values()) {
      if (entry.timerId) window.clearTimeout(entry.timerId);
    }
    timersRef.current.clear();
    realtimeBurstRef.current = { timestamps: [], coalescedCount: 0 };
    setItems([]);
  }, []);

  // Đồng bộ timer với danh sách `items`: đảm bảo mọi toast tự ẩn luôn được hẹn giờ
  // kể cả khi React batch/hoãn updater của `setItems` (ví dụ sau cập nhật Context),
  // đồng thời dọn timer của các toast đã bị đẩy khỏi stack khi vượt `maxStack`.
  useEffect(() => {
    const activeIds = new Set(items.map((t) => t.id));
    for (const id of Array.from(timersRef.current.keys())) {
      if (!activeIds.has(id)) {
        clearTimer(id);
      }
    }
    for (const item of items) {
      const duration = typeof item.duration === 'number' ? item.duration : 4500;
      if (duration > 0 && !timersRef.current.has(item.id)) {
        scheduleTimer(item);
      }
    }
  }, [items, clearTimer, scheduleTimer]);

  // Dọn toàn bộ timer khi unmount
  useEffect(() => {
    const timersMap = timersRef.current;
    return () => {
      for (const entry of timersMap.values()) {
        if (entry.timerId) window.clearTimeout(entry.timerId);
      }
      timersMap.clear();
    };
  }, []);

  return {
    items,
    enqueueToast,
    dismissToast,
    dismissToastSilent,
    pauseToast,
    resumeToast,
    clearAllToasts,
  };
}

export default useToastQueue;
