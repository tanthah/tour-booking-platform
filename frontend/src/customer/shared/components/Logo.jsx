/**
 * Logo Component - Hiển thị logo thương hiệu từ cấu hình cài đặt.
 * Nếu chưa tải logo lên hệ thống (`logoUrl` rỗng) thì để trống (không vẽ logo cố định).
 */
const Logo = ({ height = 36, logoUrl = '', lightText = false }) => {
  const cleanedUrl = typeof logoUrl === 'string' ? logoUrl.trim() : '';
  if (!cleanedUrl) {
    return null;
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        textDecoration: 'none',
        userSelect: 'none',
      }}
    >
      <img src={cleanedUrl} alt="Logo TourGo" style={{ height, objectFit: 'contain' }} />
      <span
        style={{
          fontFamily: "'Inter', sans-serif",
          fontWeight: 900,
          fontSize: `${Math.round(height * 0.58)}px`,
          letterSpacing: '1px',
          lineHeight: 1,
        }}
      >
        <span style={{ color: lightText ? '#ffffff' : '#0A2E65' }}>Tour</span>
        <span style={{ color: lightText ? '#38bdf8' : '#0086FF' }}>Go</span>
      </span>
    </div>
  );
};

export default Logo;
