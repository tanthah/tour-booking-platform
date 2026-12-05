const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const ctrl = require('../controllers/notifications.controller');

// Router ghép tương thích ngược cho mount /api/notifications:
// Tự động phân nhánh recipientType ('admin' | 'customer') theo vai trò trong JWT của req.user (HIGH-06)
router.use(authenticate);

router.get('/', ctrl.getMyNotifications);
router.get('/unread-count', ctrl.getUnreadCount);
router.patch('/read-all', ctrl.markAllAsRead);
router.patch('/:id/read', ctrl.markAsRead);
router.delete('/:id', ctrl.deleteNotification);

module.exports = router;
