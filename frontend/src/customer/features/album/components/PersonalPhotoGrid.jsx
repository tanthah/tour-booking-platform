import { Row, Col, Badge } from 'react-bootstrap';
import { Heart, Download, Lock } from 'lucide-react';

function PersonalPhotoGrid({ photos = [], allowDownload = true, onOpenLightbox, onDownloadPhoto }) {
  return (
    <div style={{ marginBottom: '48px' }}>
      <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
        <div>
          <div className="d-flex align-items-center gap-2">
            <Heart size={22} color="#ec4899" fill="#ec4899" />
            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#1e293b', margin: 0 }}>
              Khoảnh Khắc Của Riêng Bạn
            </h3>
            <Badge bg="danger" pill style={{ fontSize: '12px' }}>
              {photos.length} ảnh
            </Badge>
          </div>
          <p className="text-muted mb-0 mt-1 d-flex align-items-center gap-1" style={{ fontSize: '13px' }}>
            <Lock size={13} /> Bộ ảnh riêng tư được chọn lọc và gắn riêng cho tài khoản của bạn.
          </p>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-4 text-muted shadow-sm">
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
                  borderRadius: '16px',
                  overflow: 'hidden',
                  backgroundColor: '#e2e8f0',
                  cursor: 'pointer',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.06)',
                  transition: 'transform 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.02)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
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
                      fontSize: '12px',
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
                    onClick={(e) => onDownloadPhoto(e, photo)}
                    title="Tải ảnh này về máy"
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
                      color: '#1e293b',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                    }}
                  >
                    <Download size={14} />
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
