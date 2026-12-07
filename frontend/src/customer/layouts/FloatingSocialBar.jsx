import { Phone } from 'lucide-react';
import { getCustomerContactLinks } from '../shared/lib/contactLinks';

/**
 * Thanh nút nổi liên hệ nhanh bên phải (Facebook, Điện thoại, YouTube)
 * Hiển thị trên toàn bộ website Khách hàng và đồng bộ theo cài đặt Admin.
 */
export default function FloatingSocialBar({ settings }) {
  const { facebookUrl, youtubeUrl, phoneDisplay, telHref } = getCustomerContactLinks(settings);

  return (
    <div className="floating-social-bar d-none d-md-flex" aria-label="Liên hệ nhanh">
      <a
        href={facebookUrl}
        target="_blank"
        rel="noreferrer"
        className="floating-social-btn"
        title="Facebook"
        aria-label="Facebook"
      >
        <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      </a>

      <a
        href={telHref}
        className="floating-social-btn"
        title={`Gọi ngay: ${phoneDisplay}`}
        aria-label={`Hotline ${phoneDisplay}`}
      >
        <Phone size={18} aria-hidden="true" />
      </a>

      <a
        href={youtubeUrl}
        target="_blank"
        rel="noreferrer"
        className="floating-social-btn"
        title="YouTube"
        aria-label="YouTube"
      >
        <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      </a>
    </div>
  );
}
