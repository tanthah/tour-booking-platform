import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';

/**
 * EmptyCart — Trạng thái hiển thị khi giỏ hàng trống hoặc chưa đăng nhập / lỗi tải.
 */
const EmptyCart = ({
  title = 'Giỏ hàng của bạn đang trống',
  description = 'Hãy khám phá các tour du lịch hấp dẫn và thêm vào giỏ để đặt khi sẵn sàng.',
  actionTo = '/tour-trong-nuoc',
  actionLabel = 'Khám phá Tour',
  showIcon = true,
}) => (
  <div className="cart-page-wrapper">
    <Container>
      <div className="cart-card cart-empty">
        {showIcon && <ShoppingCart size={58} color="#94a3b8" strokeWidth={1.5} />}
        <div className="cart-empty-title">{title}</div>
        {description && <div className="cart-empty-desc">{description}</div>}
        <Link to={actionTo} className="cart-empty-btn">
          {actionLabel}
        </Link>
      </div>
    </Container>
  </div>
);

export default EmptyCart;
