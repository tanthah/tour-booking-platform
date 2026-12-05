import { useState } from 'react';
import { Star, Check, Image as ImageIcon, ChevronUp, ChevronDown } from 'lucide-react';

/**
 * TourHighlightsSection — Tab Điểm nổi bật & Mô tả tổng quan tour.
 */
const TourHighlightsSection = ({ tour }) => {
  const [descExpanded, setDescExpanded] = useState(false);

  const defaultHighlights = [
    `Khám phá trọn vẹn điểm đến tuyệt đẹp tại ${tour.destination_location}`,
    `Thời gian trải nghiệm ${tour.duration} với lộ trình tối ưu và thư giãn`,
    'Lịch trình hấp dẫn, trải nghiệm văn hóa và cảnh quan đặc sắc',
    'Hướng dẫn viên chuyên nghiệp, nhiệt tình đồng hành suốt chuyến đi',
    'Thưởng thức các món ăn đặc sản vùng miền hấp dẫn',
  ];

  const highlightsList = tour.highlights?.length > 0 ? tour.highlights : defaultHighlights;

  return (
    <>
      <div className="tour-tab-content-card">
        <h3 className="tour-section-heading">
          <Star size={20} style={{ fill: '#f97316', color: '#f97316' }} />
          <span>Điểm nổi bật</span>
        </h3>
        <ul className="tour-highlights-check-list">
          {highlightsList.map((hl, index) => (
            <li key={index} className="tour-highlights-check-item">
              <Check size={16} className="tour-highlights-check-icon" />
              <span>{hl}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="tour-tab-content-card">
        <h3 className="tour-section-heading">
          <ImageIcon size={20} style={{ color: '#2563eb' }} />
          <span>Mô tả tổng quan tour</span>
        </h3>
        <div className={`tour-overview-body ${descExpanded ? 'is-expanded' : ''}`}>
          {tour.content_html ? (
            <div className="tour-rich-content" dangerouslySetInnerHTML={{ __html: tour.content_html }} />
          ) : (
            <p style={{ fontSize: '14.5px', color: '#334155', lineHeight: 1.8, margin: 0 }}>
              {tour.description || 'Thông tin chi tiết về chuyến tham quan đang được cập nhật.'}
            </p>
          )}
        </div>
        {(tour.content_html || (tour.description && tour.description.length > 180)) && (
          <button
            type="button"
            className="tour-overview-toggle-btn"
            onClick={() => setDescExpanded((prev) => !prev)}
          >
            <span>{descExpanded ? 'Thu gọn' : 'Xem thêm'}</span>
            {descExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        )}
      </div>
    </>
  );
};

export default TourHighlightsSection;
