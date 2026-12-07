import { useEffect } from 'react';
import { Button } from 'react-bootstrap';
import { Download, X, ChevronLeft, ChevronRight } from 'lucide-react';

function PhotoLightbox({
  photo,
  index,
  total,
  allowDownload = true,
  onClose,
  onPrev,
  onNext,
  onDownload,
}) {
  useEffect(() => {
    if (!photo) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photo, onClose, onPrev, onNext]);

  if (!photo) return null;

  return (
    <div
      className="customer-root"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh kỷ niệm"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(10, 15, 29, 0.95)',
        backdropFilter: 'blur(8px)',
        zIndex: 'var(--cust-z-modal)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          color: '#fff',
        }}
      >
        <div className="tabular-nums" style={{ fontSize: '0.875rem', opacity: 0.85 }}>
          {index + 1} / {total}
        </div>

        <div className="d-flex align-items-center gap-2">
          {allowDownload && (
            <Button
              variant="light"
              size="sm"
              onClick={(e) => onDownload(e, photo)}
              className="d-inline-flex align-items-center gap-2 fw-semibold"
            >
              <Download size={15} aria-hidden="true" />
              <span>Tải ảnh về máy</span>
            </Button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình xem ảnh"
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={26} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Image Display */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          padding: '0 20px',
        }}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={onPrev}
            aria-label="Ảnh trước"
            style={{
              position: 'absolute',
              left: '20px',
              backgroundColor: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
        )}

        <img
          src={photo.url}
          alt={photo.caption || 'Ảnh kỷ niệm'}
          style={{
            maxWidth: '90vw',
            maxHeight: '78vh',
            objectFit: 'contain',
            borderRadius: '8px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
          }}
        />

        {total > 1 && (
          <button
            type="button"
            onClick={onNext}
            aria-label="Ảnh tiếp theo"
            style={{
              position: 'absolute',
              right: '20px',
              backgroundColor: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
        )}
      </div>

      {photo.caption && (
        <div
          style={{
            padding: '16px',
            textAlign: 'center',
            color: '#fff',
            fontSize: '14px',
            backgroundColor: 'rgba(0,0,0,0.4)',
          }}
        >
          {photo.caption}
        </div>
      )}
    </div>
  );
}

export default PhotoLightbox;
