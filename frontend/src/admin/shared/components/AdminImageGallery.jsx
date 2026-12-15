import { useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const isSafeImageUrl = (url) =>
  typeof url === 'string' && /^https?:\/\//i.test(url.trim());

/**
 * Gallery ảnh độc lập dành cho phân hệ Quản trị (cắt import chéo từ customer/ — HIGH-04).
 */
const AdminImageGallery = ({ images = [], thumbSize = 82, title = 'Ảnh đính kèm' }) => {
  const [activeIndex, setActiveIndex] = useState(null);

  const validImages = Array.isArray(images) ? images.filter(isSafeImageUrl) : [];
  if (validImages.length === 0) return null;

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < validImages.length;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % validImages.length);
  };

  return (
    <>
      <div className="d-flex flex-wrap gap-2 mt-2">
        {validImages.map((imgUrl, idx) => (
          <button
            key={`${imgUrl}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="p-0 border rounded-3 overflow-hidden bg-light"
            style={{
              width: `${thumbSize}px`,
              height: `${thumbSize}px`,
              cursor: 'zoom-in',
              flexShrink: 0,
            }}
            aria-label={`Xem ảnh ${idx + 1}`}
          >
            <img
              src={imgUrl}
              alt={`Ảnh đính kèm ${idx + 1}`}
              loading="lazy"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </button>
        ))}
      </div>

      <Modal
        show={isOpen}
        onHide={() => setActiveIndex(null)}
        centered
        size="lg"
        className="admin-root admin-modal"
        dialogClassName="admin-modal-dialog"
      >
        <Modal.Header closeButton className="py-2 admin-modal-header">
          <Modal.Title className="admin-modal-title" style={{ fontSize: '15px', fontWeight: 600 }}>
            {title} ({isOpen ? activeIndex + 1 : 0}/{validImages.length})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center bg-dark p-3 position-relative">
          {isOpen && (
            <img
              src={validImages[activeIndex]}
              alt={`Ảnh đính kèm ${activeIndex + 1}`}
              style={{
                maxWidth: '100%',
                maxHeight: '72vh',
                objectFit: 'contain',
                borderRadius: '6px',
              }}
            />
          )}

          {validImages.length > 1 && (
            <div className="d-flex justify-content-center gap-3 mt-3">
              <Button type="button" variant="outline-light" size="sm" onClick={handlePrev}>
                <ChevronLeft size={16} /> Trước
              </Button>
              <Button type="button" variant="outline-light" size="sm" onClick={handleNext}>
                Sau <ChevronRight size={16} />
              </Button>
            </div>
          )}
        </Modal.Body>
      </Modal>
    </>
  );
};

export default AdminImageGallery;
