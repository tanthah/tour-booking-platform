import { useState, useEffect } from 'react';
import { Calendar, MapPin, Sparkles, User, Heart, Lock, MessageSquare } from 'lucide-react';
import { previewCard } from '../api/albums.api';
import { CARD_STATUS_META } from '../constants/albumsConstants';
import {
  AdminModal,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
} from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function CardPreviewModal({ show = true, cardId, onClose }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!show || !cardId) return;
    let active = true;
    async function fetchPreview() {
      try {
        setLoading(true);
        setError(null);
        const res = await previewCard(cardId);
        if (active && res?.success) {
          setData(res.data);
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải xem trước thiệp').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchPreview();
    return () => {
      active = false;
    };
  }, [show, cardId, reloadKey]);

  if (!cardId) return null;

  const card = data?.card || {};
  const tour = card.tour_info || {};
  const personalPhotos = data?.personal_photos || [];

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      size="lg"
      title={
        <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <Sparkles size={18} className="admin-text-primary" />
          <span>Xem Trước Thiệp Điện Tử</span>
          {card.status && <StatusBadge status={card.status} statusMap={CARD_STATUS_META} />}
        </span>
      }
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Đóng
        </button>
      }
    >
      {loading ? (
        <LoadingState compact message="Đang tải giao diện thiệp..." />
      ) : error ? (
        <ErrorState
          compact
          title="Không thể tải xem trước thiệp"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : (
        <div style={{ maxWidth: '680px', margin: '0 auto' }}>
          <div className="admin-card-hero">
            {card.cover_photo?.url ? (
              <img
                src={card.cover_photo.url}
                alt="Cover"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div
                className="admin-text-muted"
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                Chưa chọn ảnh bìa
              </div>
            )}
            <div className="admin-card-hero-overlay">
              <span
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  opacity: 0.9,
                }}
              >
                Kỷ niệm chuyến đi TourGo
              </span>
              <h2 style={{ margin: '6px 0 10px', fontSize: '1.45rem', fontWeight: 700 }}>
                {tour.tour_name || 'Hành Trình Đáng Nhớ'}
              </h2>
              <div className="admin-row-gap-md" style={{ flexWrap: 'wrap', fontSize: '0.85rem' }}>
                <span className="admin-row-gap-sm" style={{ gap: '6px' }}>
                  <Calendar size={15} />
                  {tour.departure_date
                    ? new Date(tour.departure_date).toLocaleDateString('vi-VN')
                    : '---'}
                </span>
                {tour.meeting_point && (
                  <span className="admin-row-gap-sm" style={{ gap: '6px' }}>
                    <MapPin size={15} />
                    {tour.meeting_point}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            className="admin-subcard admin-subcard--muted"
            style={{ padding: '20px', marginBottom: '22px' }}
          >
            <div className="admin-row-gap-sm" style={{ marginBottom: '12px' }}>
              <User size={18} className="admin-text-primary" />
              <span className="admin-cell-strong">
                Kính gửi: <strong>{card.recipient_name}</strong>
              </span>
            </div>
            <p
              style={{
                fontSize: '0.92rem',
                lineHeight: 1.7,
                whiteSpace: 'pre-line',
                margin: '0 0 14px',
              }}
            >
              {card.greeting_message}
            </p>

            {card.personal_message && (
              <div className="admin-quote-callout">
                <div
                  className="admin-row-gap-sm"
                  style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '4px', gap: '6px' }}
                >
                  <MessageSquare size={14} />
                  <span>Lời nhắn riêng từ đoàn:</span>
                </div>
                <div style={{ fontSize: '0.875rem', fontStyle: 'italic' }}>
                  &ldquo;{card.personal_message}&rdquo;
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="admin-kv-row" style={{ marginBottom: '12px' }}>
              <div className="admin-row-gap-sm">
                <Heart size={18} className="admin-text-danger" />
                <h4 className="admin-card-title">
                  Khoảnh Khắc Của Riêng Khách ({personalPhotos.length})
                </h4>
              </div>
              <span className="admin-row-gap-sm admin-cell-sub" style={{ gap: '4px' }}>
                <Lock size={12} /> Chế độ riêng tư
              </span>
            </div>

            {personalPhotos.length === 0 ? (
              <EmptyState compact title="Chưa có ảnh cá nhân nào được gắn cho khách hàng này." />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                  gap: '12px',
                }}
              >
                {personalPhotos.map((p) => (
                  <div key={p._id} className="admin-photo-tile" style={{ height: '140px', cursor: 'default' }}>
                    <img
                      src={p.thumbnail_url || p.url}
                      alt={p.caption || 'Ảnh riêng'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminModal>
  );
}

export default CardPreviewModal;
