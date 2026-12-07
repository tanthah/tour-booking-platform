import { Col, Row } from 'react-bootstrap';
import { Heart } from 'lucide-react';
import TourCard from '../../tours/components/TourCard';
import LoadingState from '../../../shared/components/LoadingState';
import EmptyState from '../../../shared/components/EmptyState';
import ErrorState from '../../../shared/components/ErrorState';
import { useWishlist } from '../context/WishlistContext';
import '../styles/wishlist.css';

const UserWishlistList = () => {
  const { favoriteTours, loading, error } = useWishlist();

  if (loading) {
    return <LoadingState message="Đang tải tour yêu thích..." minHeight="220px" />;
  }

  if (error) {
    return <ErrorState title="Không thể tải danh sách yêu thích" message={error} plain />;
  }

  if (!favoriteTours.length) {
    return (
      <EmptyState
        icon={<Heart size={40} style={{ color: 'var(--cust-wishlist)' }} />}
        title="Bạn chưa lưu tour yêu thích nào"
        description="Bấm biểu tượng trái tim trên tour để lưu lại và xem sau."
        actionTo="/tours"
        actionLabel="Khám phá các tour"
        plain
      />
    );
  }

  return (
    <div className="user-wishlist-list">
      <div className="user-wishlist-heading">
        <div>
          <h4>Danh sách yêu thích</h4>
          <p>{favoriteTours.length} tour đã lưu</p>
        </div>
      </div>
      <Row className="g-3">
        {favoriteTours.map((tour) => (
          <Col key={tour._id} sm={6} xl={4}>
            <TourCard tour={tour} />
          </Col>
        ))}
      </Row>
    </div>
  );
};

export default UserWishlistList;
