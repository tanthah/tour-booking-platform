import { Row, Col } from 'react-bootstrap';
import { Compass } from 'lucide-react';
import TourCard from './TourCard';

/**
 * SimilarTours — Khối gợi ý các tour tương tự cùng danh mục / khoảng giá ở cuối trang chi tiết (Q4e).
 */
const SimilarTours = ({ tours = [] }) => {
  if (!Array.isArray(tours) || tours.length === 0) {
    return null;
  }

  return (
    <section className="mt-5 pt-4 border-top">
      <div className="d-flex align-items-center gap-2 mb-3">
        <Compass size={22} style={{ color: '#ea580c' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
          Tour tương tự bạn có thể thích
        </h3>
      </div>
      <Row className="gy-4">
        {tours.map((item) => (
          <Col key={item._id || item.id} lg={3} md={6} xs={12}>
            <TourCard tour={item} />
          </Col>
        ))}
      </Row>
    </section>
  );
};

export default SimilarTours;
