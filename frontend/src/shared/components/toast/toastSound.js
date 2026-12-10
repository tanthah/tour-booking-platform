/**
 * Quản lý âm thanh thông báo nội bộ cho cả Customer & Admin (không phụ thuộc domain ngoài).
 * - Tôn trọng trạng thái bật/tắt lưu trong localStorage (bọc try/catch).
 * - Giới hạn tối đa 1 lần phát / 2 giây để tránh ồn khi có thông báo dồn dập.
 * - Hỗ trợ URL âm thanh tùy chỉnh do Admin cập nhật trong Cài đặt chung (`settings.notification_sound_url`).
 * - Bắt lỗi autoplay im lặng (không gây lỗi console).
 */

export const DEFAULT_NOTIFICATION_SOUND_URL = '/sounds/notify.wav';

const SOUND_STORAGE_KEYS = Object.freeze({
  customer: 'tourgo_customer_notif_sound',
  admin: 'tourgo_admin_notif_sound',
});

const SOUND_DEFAULTS = Object.freeze({
  customer: true,
  admin: false,
});

const SOUND_THROTTLE_MS = 2000;

let lastPlayedAt = 0;
let configuredSoundUrl = '';

export function setCustomNotificationSoundUrl(url) {
  configuredSoundUrl = typeof url === 'string' ? url.trim() : '';
}

export function getNotificationSoundUrl() {
  return configuredSoundUrl || DEFAULT_NOTIFICATION_SOUND_URL;
}

export function isNotificationSoundEnabled(channel = 'customer') {
  const key = SOUND_STORAGE_KEYS[channel] || SOUND_STORAGE_KEYS.customer;
  const fallback = SOUND_DEFAULTS[channel] ?? false;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === 'true';
  } catch {
    return fallback;
  }
}

export function setNotificationSoundEnabled(channel = 'customer', enabled = true) {
  const key = SOUND_STORAGE_KEYS[channel] || SOUND_STORAGE_KEYS.customer;
  try {
    window.localStorage.setItem(key, String(Boolean(enabled)));
  } catch {
    // Bỏ qua nếu môi trường chặn localStorage
  }
  return Boolean(enabled);
}

function playWebAudioFallback() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1318.5, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
    osc.onended = () => {
      ctx.close?.().catch(() => {});
    };
  } catch {
    // Bỏ qua nếu trình duyệt chặn AudioContext
  }
}

export function playNotificationSound(channel = 'customer', { force = false, customUrl } = {}) {
  if (!force && !isNotificationSoundEnabled(channel)) {
    return false;
  }

  const now = Date.now();
  if (!force && now - lastPlayedAt < SOUND_THROTTLE_MS) {
    return false;
  }
  lastPlayedAt = now;

  const src = (typeof customUrl === 'string' && customUrl.trim()) || getNotificationSoundUrl();

  try {
    if (typeof window.Audio !== 'function') {
      if (force) playWebAudioFallback();
      return false;
    }
    const audio = new window.Audio(src);
    audio.volume = 0.45;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (force) playWebAudioFallback();
      });
    }
    return true;
  } catch {
    if (force) playWebAudioFallback();
    return false;
  }
}

export function resetSoundThrottleForTest() {
  lastPlayedAt = 0;
}
