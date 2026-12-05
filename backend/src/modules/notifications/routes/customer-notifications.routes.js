const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const ctrl = require('../controllers/notifications.controller');

router.use(authenticate, (req, res, next) => {
  req.notificationRecipientType = 'customer';
  next();
});

router.get('/', ctrl.getMyNotifications);
router.get('/unread-count', ctrl.getUnreadCount);
router.patch('/read-all', ctrl.markAllAsRead);
router.patch('/:id/read', ctrl.markAsRead);
router.delete('/:id', ctrl.deleteNotification);

module.exports = router;
