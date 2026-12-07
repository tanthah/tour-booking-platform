import { Row, Col } from 'react-bootstrap';
import { Heart, Download, Lock } from 'lucide-react';
import StatusBadge from '../../../shared/components/StatusBadge';

function PersonalPhotoGrid({ photos = [], allowDownload = true, onOpenLightbox, onDownloadPhoto }) {
  return (
    <div style={{ marginBottom: '48px' }}>
      <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Heart size={22} color="#ec4899" fill="#ec4899" aria-hidden="true" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cust-text)', margin: 0 }}>
              Khoảnh khắc của riêng bạn
            </h2>
            <StatusBadge tone="danger">{photos.length} ảnh</StatusBadge>
          </div>
          <p className="text-muted mb-0 mt-1 d-flex align-items-center gap-1" style={{ fontSize: '0.8125rem' }}>
            <Lock size={13} aria-hidden="true" /> Bộ ảnh riêng tư được chọn lọc và gắn riêng cho tài khoản của bạn.
          </p>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="cust-card text-center py-5 text-muted">
          Chưa có ảnh cá nhân nào được gắn cho thiệp này.
        </div>
      ) : (
        <Row className="g-3">
          {photos.map((photo, idx) => (
            <Col key={photo._id} xs={6} sm={4} md={3}>
              <div
                style={{
                  position: 'relative',
                  height: '190px',
                  borderRadius: 'var(--cust-radius-md)',
                  overflow: 'hidden',
                  backgroundColor: 'var(--cust-surface-subtle)',
                  cursor: 'pointer',
                  boxShadow: 'var(--cust-shadow-sm)',
                  transition: 'transform 0.2s ease',
                }}
                onClick={() => onOpenLightbox(photo, idx)}
              >
                <img
                  src={photo.thumbnail_url || photo.url}
                  alt={photo.caption || 'Ảnh riêng của bạn'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 40%)',
                  }}
                />

                {photo.caption && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '10px',
                      right: allowDownload ? '44px' : '10px',
                      color: '#fff',
                      fontSize: '0.75rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {photo.caption}
                  </div>
                )}

                {allowDownload && (
                  <button
                    type="button"
                    onClick={(e) => onDownloadPhoto(e, photo)}
                    title="Tải ảnh này về máy"
                    aria-label="Tải ảnh này về máy"
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      right: '8px',
                      backgroundColor: 'rgba(255,255,255,0.92)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '32px',
                      height: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--cust-text)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  >
                    <Download size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}

export default PersonalPhotoGrid;
