import { Calendar } from 'lucide-react';

/**
 * ItineraryTimeline — Hiển thị lịch trình chi tiết theo từng ngày cùng hình ảnh minh họa.
 */
const ItineraryTimeline = ({ itinerary = [] }) => (
  <div className="tour-tab-content-card">
    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
      Lịch trình chi tiết
    </h3>
    <p className="text-muted" style={{ fontSize: '13.5px', marginBottom: '20px' }}>
      Lộ trình chuyến tham quan được thiết kế khoa học, mang lại trải nghiệm trọn vẹn nhất.
    </p>

    {itinerary && itinerary.length > 0 ? (
      <div className="tour-timeline-wrapper">
        {itinerary.map((item, idx) => {
          const dayImgs = Array.isArray(item.images) && item.images.length > 0
            ? item.images
            : (item.image ? [item.image] : []);

          return (
            <div className="tour-timeline-day" key={idx}>
              <div className="tour-timeline-dot" />
              <span className="tour-timeline-badge">{item.day_title}</span>
              <div className="tour-timeline-card">
                <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.75, marginBottom: dayImgs.length > 0 ? '14px' : '0' }}>
                  {item.description}
                </p>
                {dayImgs.length === 1 && (
                  <img
                    src={dayImgs[0]}
                    alt={item.day_title}
                    style={{ width: '100%', borderRadius: '10px', height: '240px', objectFit: 'cover' }}
                  />
                )}
                {dayImgs.length > 1 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                    {dayImgs.map((imgUrl, i) => (
                      <img
                        key={i}
                        src={imgUrl}
                        alt={`${item.day_title} ${i + 1}`}
                        style={{ width: '100%', borderRadius: '8px', height: '130px', objectFit: 'cover' }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="text-center py-5 text-muted">
        <Calendar size={36} className="text-warning mb-2" />
        <p style={{ fontSize: '14px' }}>
          Lịch trình chi tiết đang được cập nhật. Quý khách vui lòng liên hệ tư vấn viên để nhận lộ trình cụ thể.
        </p>
      </div>
    )}
  </div>
);

export default ItineraryTimeline;
