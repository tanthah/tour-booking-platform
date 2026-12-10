const express = require('express');
const router = express.Router();

const adminDepartmentRoutes = require('../rbac/routes/admin-departments.routes');
const adminStaffRoutes = require('../staff/routes/admin-staff.routes');
const adminCustomerRoutes = require('../customers/routes/admin-customers.routes');
const adminPermissionRoutes = require('../rbac/routes/admin-permissions.routes');
const adminAuditRoutes = require('../audit/routes/admin-audit.routes');
const articleAdminRoutes = require('../news/routes/admin-news.routes');
const articleCategoryAdminRoutes = require('../news/routes/admin-news-category.routes');
const journeyAdminRoutes = require('../journeys/routes/admin-journeys.routes');
const guideRoutes = require('../journeys/routes/admin-guides.routes');
const adminDashboardRoutes = require('../dashboard/routes/admin-dashboard.routes');
const adminPaymentsRoutes = require('../payments/routes/admin-payments.routes');
const adminCancellationsRoutes = require('../cancellations/routes/admin-cancellations.routes');
const adminEmailsRoutes = require('../emails/routes/admin-emails.routes');

// Thống kê tổng quan & doanh thu: /api/admin/dashboard
router.use('/dashboard', adminDashboardRoutes);

// Quản lý phòng ban: /api/admin/departments
router.use('/departments', adminDepartmentRoutes);

// Quản lý tài khoản nhân viên (tách riêng): /api/admin/staff
router.use('/staff', adminStaffRoutes);

// Quản lý tài khoản khách hàng (tách riêng): /api/admin/customers
router.use('/customers', adminCustomerRoutes);

// Danh mục quyền catalog kèm metadata (level, optIn, requires): /api/admin/permissions
router.use('/permissions', adminPermissionRoutes);

// Nhật ký kiểm toán: /api/admin/audit-logs
router.use('/audit-logs', adminAuditRoutes);

// Quản lý Tin tức / Bài viết: /api/admin/articles
router.use('/articles', articleAdminRoutes);

// Quản lý Danh mục Tin tức: /api/admin/article-categories
router.use('/article-categories', articleCategoryAdminRoutes);

// Quản lý Hành trình Tour (Admin): /api/admin/journeys
router.use('/journeys', journeyAdminRoutes);

// Quản lý giao dịch thanh toán ZaloPay: /api/admin/payments
router.use('/payments', adminPaymentsRoutes);

// Quản lý Hủy tour 2 bước & Hoàn tiền: /api/admin/cancellations
router.use('/cancellations', adminCancellationsRoutes);

// Quản lý & Gửi Email thủ công / chiến dịch: /api/admin/emails
router.use('/emails', adminEmailsRoutes);

// Quản lý Hướng dẫn viên & Phân công nhiều HDV / Trưởng đoàn tạm thời (GĐ10): /api/admin/guides, /api/admin/departures/:id/guides
router.use('/', guideRoutes);

module.exports = router;
