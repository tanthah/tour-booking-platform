import { NotificationProvider } from '../modules/notification/NotificationContext';
import { WishlistProvider } from '../modules/wishlist/WishlistContext';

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
