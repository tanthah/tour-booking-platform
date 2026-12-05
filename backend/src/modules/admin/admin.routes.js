const express = require('express');
const router = express.Router();

const adminDepartmentRoutes = require('../authorization/routes/adminDepartment.routes');
const adminStaffRoutes = require('../authorization/routes/adminStaff.routes');
const adminCustomerRoutes = require('../authorization/routes/adminCustomer.routes');
const adminPermissionRoutes = require('../authorization/routes/adminPermission.routes');
const adminUserRoutes = require('./adminUser.routes');
const adminRoleRoutes = require('./adminRole.routes');
const adminAuditRoutes = require('../audit/routes/admin-audit.routes');
const articleAdminRoutes = require('../news/routes/admin-news.routes');
const articleCategoryAdminRoutes = require('../news/routes/admin-news-category.routes');
const journeyAdminRoutes = require('../journeys/routes/admin-journeys.routes');
const guideRoutes = require('../journeys/routes/admin-guides.routes');
const adminDashboardRoutes = require('../dashboard/routes/admin-dashboard.routes');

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

// Alias tạm cho người dùng cũ (giữ tương thích đến GĐ9): /api/admin/users
router.use('/users', adminUserRoutes);

// Vai trò hệ thống (giữ tương thích đến GĐ9): /api/admin/roles
router.use('/roles', adminRoleRoutes);

// Nhật ký kiểm toán: /api/admin/audit-logs
router.use('/audit-logs', adminAuditRoutes);

// Quản lý Tin tức / Bài viết: /api/admin/articles
router.use('/articles', articleAdminRoutes);

// Quản lý Danh mục Tin tức: /api/admin/article-categories
router.use('/article-categories', articleCategoryAdminRoutes);

// Quản lý Hành trình Tour (Admin): /api/admin/journeys
router.use('/journeys', journeyAdminRoutes);

// Quản lý Hướng dẫn viên & Phân công nhiều HDV / Trưởng đoàn tạm thời (GĐ10): /api/admin/guides, /api/admin/departures/:id/guides
router.use('/', guideRoutes);

module.exports = router;
