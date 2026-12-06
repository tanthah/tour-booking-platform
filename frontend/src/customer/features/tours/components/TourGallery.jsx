import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

/**
 * TourGallery — Khối ảnh đại diện lớn kèm nút điều hướng, bộ đếm và lưới thumbnail.
 */
const TourGallery = ({ title, mainImage, galleryImages = [], activeImage, onSelectImage }) => {
  const currentSrc = activeImage || mainImage;
  const currentImageIndex = Math.max(
    0,
    galleryImages.findIndex((img) => img === currentSrc)
  );

  const handlePrev = () => {
    if (galleryImages.length <= 1) return;
    const prevIdx = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
    onSelectImage(galleryImages[prevIdx]);
  };

  const handleNext = () => {
    if (galleryImages.length <= 1) return;
    const nextIdx = (currentImageIndex + 1) % galleryImages.length;
    onSelectImage(galleryImages[nextIdx]);
  };

  return (
    <div className="tour-gallery-card mb-4">
      <div className="tour-detail-main-stage mb-3">
        <img
          src={currentSrc}
          alt={title}
          className="tour-detail-main-img"
        />

        {galleryImages.length > 0 && (
          <div className="tour-gallery-counter">
            <ImageIcon size={14} />
            <span>{currentImageIndex + 1} / {galleryImages.length}</span>
          </div>
        )}

        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              className="tour-gallery-nav prev"
              onClick={handlePrev}
              aria-label="Ảnh trước"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="tour-gallery-nav next"
              onClick={handleNext}
              aria-label="Ảnh tiếp theo"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {galleryImages.length > 1 && (
        <div className="tour-gallery-thumbs-grid">
          {galleryImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              className={`tour-detail-thumb-btn ${currentSrc === img ? 'active' : ''}`}
              onClick={() => onSelectImage(img)}
            >
              <img
                src={img}
                alt={`Ảnh ${idx + 1}`}
                className="tour-detail-thumb-img"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TourGallery;
