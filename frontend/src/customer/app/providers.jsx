import { NotificationProvider } from '../features/notifications/context/NotificationContext';
import { WishlistProvider } from '../features/wishlist/context/WishlistContext';

/**
 * Gộp các Context Provider dùng chung cho phân hệ Khách hàng.
 */
export default function CustomerProviders({ user, children }) {
  return (
    <NotificationProvider user={user}>
      <WishlistProvider user={user}>{children}</WishlistProvider>
    </NotificationProvider>
  );
}
