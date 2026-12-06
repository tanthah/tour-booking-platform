import axiosAdmin from '../../../shared/lib/api-client';
import { createAdminSocket } from '../../../shared/lib/socket-client';

const adminNotificationsApi = {
  getNotifications(params = { page: 1, limit: 20 }) {
    return axiosAdmin.get('/notifications', { params });
  },

  getUnreadCount() {
    return axiosAdmin.get('/notifications/unread-count');
  },

  markAsRead(notificationId) {
    return axiosAdmin.patch(`/notifications/${notificationId}/read`);
  },

  markAllAsRead() {
    return axiosAdmin.patch('/notifications/read-all');
  },

  deleteNotification(notificationId) {
    return axiosAdmin.delete(`/notifications/${notificationId}`);
  },

  createSocket() {
    return createAdminSocket({ reconnectionDelay: 2000 });
  },
};

export default adminNotificationsApi;
