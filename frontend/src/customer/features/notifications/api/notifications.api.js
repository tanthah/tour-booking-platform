import axiosClient from '../../../shared/lib/api-client';
import { createCustomerSocket } from '../../../shared/lib/socket-client';

export const getMyNotifications = (params = { page: 1, limit: 20 }) => {
  return axiosClient.get('/notifications', { params });
};

export const getUnreadCount = () => {
  return axiosClient.get('/notifications/unread-count');
};

export const markNotificationRead = (notificationId) => {
  return axiosClient.patch(`/notifications/${notificationId}/read`);
};

export const markAllNotificationsRead = () => {
  return axiosClient.patch('/notifications/read-all');
};

export const deleteNotification = (notificationId) => {
  return axiosClient.delete(`/notifications/${notificationId}`);
};

export const createNotificationSocket = () => {
  return createCustomerSocket({ reconnectionDelay: 2000 });
};
