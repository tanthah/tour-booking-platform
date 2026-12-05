const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const ctrl = require('../controllers/notifications.controller');

// Bảo vệ phân quyền 2 lớp (Default-Deny) cho kênh thông báo quản trị
router.use(authenticate, requireStaffOrAdmin, (req, res, next) => {
  req.notificationRecipientType = 'admin';
  next();
});

router.get('/', ctrl.getMyNotifications);
router.get('/unread-count', ctrl.getUnreadCount);
router.patch('/read-all', ctrl.markAllAsRead);
router.patch('/:id/read', ctrl.markAsRead);
router.delete('/:id', ctrl.deleteNotification);

module.exports = router;
