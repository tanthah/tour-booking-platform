import { Calendar, MapPin, Sparkles, Quote } from 'lucide-react';

function EcardViewer({ card }) {
  const tour = card?.tour_info || {};
  const depDate = tour.departure_date
    ? new Date(tour.departure_date).toLocaleDateString('vi-VN')
    : '';

  return (
    <>
      {/* 1. Hero Cover Section */}
      <div
        style={{
          position: 'relative',
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.2)',
          backgroundColor: '#0f172a',
          height: '360px',
          marginBottom: '32px',
        }}
      >
        {card.cover_photo?.url ? (
          <img
            src={card.cover_photo.url}
            alt={tour.tour_name || 'Cover'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div className="w-100 h-100 d-flex align-items-center justify-content-center text-white-50">
            <Sparkles size={48} />
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(to top, rgba(15,23,42,0.92) 0%, rgba(15,23,42,0.4) 50%, transparent 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '32px',
            color: '#fff',
          }}
        >
          <div className="d-flex align-items-center gap-2 mb-2">
            <span
              style={{
                backgroundColor: '#ea580c',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: '6px',
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            >
              TourGo Souvenir
            </span>
            <span style={{ fontSize: '13px', color: '#cbd5e1' }}>
              Mã tour: {tour.tour_code || 'TOUR'}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: 800, margin: '4px 0 12px' }}>
            {tour.tour_name}
          </h1>

          <div className="d-flex flex-wrap gap-3 text-light" style={{ fontSize: '14px', opacity: 0.9 }}>
            {depDate && (
              <span className="d-inline-flex align-items-center gap-1">
                <Calendar size={16} color="#fb923c" /> Khởi hành: <strong>{depDate}</strong>
              </span>
            )}
            {tour.meeting_point && (
              <span className="d-inline-flex align-items-center gap-1">
                <MapPin size={16} color="#fb923c" /> Tập trung: <strong>{tour.meeting_point}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Greeting Card */}
      <div
        style={{
          backgroundColor: '#fff',
          borderRadius: '24px',
          boxShadow: '0 10px 30px -10px rgba(0,0,0,0.08)',
          border: '1px solid #fed7aa',
          padding: '40px 32px',
          marginBottom: '40px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '24px',
            right: '24px',
            opacity: 0.15,
            pointerEvents: 'none',
          }}
        >
          <Sparkles size={110} color="#ea580c" />
        </div>

        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          <div className="text-center mb-4">
            <span
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: '#ea580c',
                letterSpacing: '2px',
                textTransform: 'uppercase',
              }}
            >
              — THƯ CẢM ƠN & KỶ NIỆM —
            </span>
            <h3 style={{ fontSize: '24px', fontWeight: 800, color: '#1e293b', marginTop: '6px' }}>
              Kính gửi quý khách {card.recipient_name}
            </h3>
          </div>

          <p
            style={{
              color: '#334155',
              fontSize: '16px',
              lineHeight: 1.85,
              whiteSpace: 'pre-line',
              textAlign: 'justify',
              margin: '0 0 24px',
            }}
          >
            {card.greeting_message}
          </p>

          {card.personal_message && (
            <div
              style={{
                backgroundColor: '#fff7ed',
                borderLeft: '4px solid #ea580c',
                borderRadius: '0 14px 14px 0',
                padding: '18px 22px',
                marginBottom: '28px',
              }}
            >
              <div
                className="d-flex align-items-center gap-2 mb-2 fw-bold"
                style={{ fontSize: '13px', color: '#c2410c' }}
              >
                <Quote size={16} /> LỜI NHẮN THÂN THƯƠNG TỪ ĐOÀN
              </div>
              <div style={{ color: '#9a3412', fontStyle: 'italic', fontSize: '15px', lineHeight: 1.7 }}>
                &ldquo;{card.personal_message}&rdquo;
              </div>
            </div>
          )}

          <div className="text-end pt-3 border-top" style={{ color: '#64748b', fontSize: '13px' }}>
            <div className="fw-bold text-dark" style={{ fontSize: '15px' }}>
              Đội ngũ TourGo & Hướng dẫn viên
            </div>
            <div>Trân trọng cảm ơn quý khách!</div>
          </div>
        </div>
      </div>
    </>
  );
}

export default EcardViewer;
