const express = require('express');
const router = express.Router();
const adminAuditController = require('../controllers/admin-audit.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');

// Mọi thao tác xem nhật ký kiểm toán bắt buộc đăng nhập + vai trò Admin/Nhân viên + quyền audit.view (Default-Deny)
router.use(authenticate, requireStaffOrAdmin, requirePermission(PERMISSIONS.AUDIT_VIEW));

// Truy vấn danh sách Audit Log
router.get('/', adminAuditController.getAuditLogs);

module.exports = router;
