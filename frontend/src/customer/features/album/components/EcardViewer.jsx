import { Calendar, MapPin, Sparkles, Quote } from 'lucide-react';
import { formatDate } from '../../../shared/utils/formatters';

function EcardViewer({ card }) {
  const tour = card?.tour_info || {};
  const depDate = tour.departure_date ? formatDate(tour.departure_date) : '';

  return (
    <>
      {/* 1. Hero Cover Section */}
      <div
        style={{
          position: 'relative',
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.2)',
          backgroundColor: 'var(--cust-navy)',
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
            <Sparkles size={48} aria-hidden="true" />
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
                backgroundColor: 'var(--cust-primary)',
                color: '#fff',
                fontSize: '0.6875rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '6px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              TourGo Souvenir
            </span>
            <span style={{ fontSize: '0.8125rem', color: '#cbd5e1' }}>
              Mã tour: {tour.tour_code || 'TOUR'}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: 800, margin: '4px 0 12px' }}>
            {tour.tour_name}
          </h1>

          <div className="d-flex flex-wrap gap-3 text-light" style={{ fontSize: '0.875rem', opacity: 0.9 }}>
            {depDate && (
              <span className="d-inline-flex align-items-center gap-1 tabular-nums">
                <Calendar size={16} color="#fb923c" aria-hidden="true" /> Khởi hành: <strong>{depDate}</strong>
              </span>
            )}
            {tour.meeting_point && (
              <span className="d-inline-flex align-items-center gap-1">
                <MapPin size={16} color="#fb923c" aria-hidden="true" /> Tập trung: <strong>{tour.meeting_point}</strong>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Greeting Card */}
      <div
        style={{
          backgroundColor: 'var(--cust-surface)',
          borderRadius: '24px',
          boxShadow: 'var(--cust-shadow-md)',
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
            opacity: 0.14,
            pointerEvents: 'none',
          }}
        >
          <Sparkles size={110} color="var(--cust-primary)" aria-hidden="true" />
        </div>

        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          <div className="text-center mb-4">
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--cust-primary-text)',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              — Thư cảm ơn & kỷ niệm —
            </span>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--cust-text)', marginTop: '6px' }}>
              Gửi bạn {card.recipient_name}
            </h2>
          </div>

          <p
            style={{
              color: 'var(--cust-text-secondary)',
              fontSize: '1rem',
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
                backgroundColor: 'var(--cust-primary-soft)',
                borderLeft: '4px solid var(--cust-primary)',
                borderRadius: '0 14px 14px 0',
                padding: '18px 22px',
                marginBottom: '28px',
              }}
            >
              <div
                className="d-flex align-items-center gap-2 mb-2 fw-bold"
                style={{ fontSize: '0.8125rem', color: 'var(--cust-primary-text)' }}
              >
                <Quote size={16} aria-hidden="true" /> Lời nhắn thân thương từ đoàn
              </div>
              <div style={{ color: 'var(--cust-primary-text-strong)', fontStyle: 'italic', fontSize: '0.95rem', lineHeight: 1.7 }}>
                &ldquo;{card.personal_message}&rdquo;
              </div>
            </div>
          )}

          <div className="text-end pt-3 border-top" style={{ color: 'var(--cust-muted)', fontSize: '0.8125rem' }}>
            <div className="fw-bold" style={{ fontSize: '0.95rem', color: 'var(--cust-text)' }}>
              Đội ngũ TourGo & Hướng dẫn viên
            </div>
            <div>Trân trọng cảm ơn bạn đã đồng hành cùng TourGo!</div>
          </div>
        </div>
      </div>
    </>
  );
}

export default EcardViewer;
