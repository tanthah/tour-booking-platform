import { NotificationProvider } from '../features/notifications/context/NotificationContext';
import { WishlistProvider } from '../features/wishlist/context/WishlistContext';
import { CustomerFeedbackProvider } from '../shared/context/CustomerFeedbackContext';

/**
 * Gộp các Context Provider dùng chung cho phân hệ Khách hàng.
 */
export default function CustomerProviders({ user, children }) {
  return (
    <CustomerFeedbackProvider>
      <NotificationProvider user={user}>
        <WishlistProvider user={user}>{children}</WishlistProvider>
      </NotificationProvider>
    </CustomerFeedbackProvider>
  );
}
