import { Container } from 'react-bootstrap';
import { ShoppingCart } from 'lucide-react';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import EmptyState from '../../../shared/components/EmptyState';

/**
 * EmptyCart — Trạng thái hiển thị khi giỏ hàng trống hoặc chưa đăng nhập / lỗi tải.
 */
const EmptyCart = ({
  title = 'Giỏ hàng của bạn đang trống',
  description = 'Hãy khám phá các tour du lịch hấp dẫn và thêm vào giỏ để đặt khi sẵn sàng.',
  actionTo = '/tour-trong-nuoc',
  actionLabel = 'Khám phá tour',
  showIcon = true,
}) => (
  <div className="cart-page-wrapper">
    <CustomerBreadcrumb items={[{ label: 'Giỏ hàng' }]} />
    <Container>
      <EmptyState
        icon={showIcon ? <ShoppingCart size={44} strokeWidth={1.6} /> : null}
        title={title}
        description={description}
        actionTo={actionTo}
        actionLabel={actionLabel}
      />
    </Container>
  </div>
);

export default EmptyCart;
