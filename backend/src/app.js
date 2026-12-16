const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const adminDashboardRoutes = require('./modules/dashboard/routes/admin-dashboard.routes');
const customerNewsRoutes = require('./modules/news/routes/customer-news.routes');
const adminNewsRoutes = require('./modules/news/routes/admin-news.routes');
const adminNewsCategoryRoutes = require('./modules/news/routes/admin-news-category.routes');
const customerPromotionsRoutes = require('./modules/promotions/routes/customer-promotions.routes');
const adminPromotionsRoutes = require('./modules/promotions/routes/admin-promotions.routes');
const customerSupportRoutes = require('./modules/support/routes/customer-support.routes');
const adminSupportRoutes = require('./modules/support/routes/admin-support.routes');
const customerDeparturesRoutes = require('./modules/departures/routes/customer-departures.routes');
const adminDeparturesRoutes = require('./modules/departures/routes/admin-departures.routes');
const customerCartRoutes = require('./modules/cart/routes/customer-cart.routes');
const customerNotificationsRoutes = require('./modules/notifications/routes/customer-notifications.routes');
const adminNotificationsRoutes = require('./modules/notifications/routes/admin-notifications.routes');
const customerJourneysRoutes = require('./modules/journeys/routes/customer-journeys.routes');
const adminJourneysRoutes = require('./modules/journeys/routes/admin-journeys.routes');
const adminGuidesRoutes = require('./modules/journeys/routes/admin-guides.routes');
const customerAlbumsRoutes = require('./modules/albums/routes/customer-albums.routes');
const adminAlbumsRoutes = require('./modules/albums/routes/admin-albums.routes');
const adminCardsRoutes = require('./modules/albums/routes/admin-cards.routes');
const authRoutes = require('./modules/auth/routes/auth.routes');
const customerProfileRoutes = require('./modules/customers/routes/customer-profile.routes');
const adminCustomersRoutes = require('./modules/customers/routes/admin-customers.routes');
const adminDepartmentsRoutes = require('./modules/rbac/routes/admin-departments.routes');
const adminPermissionsRoutes = require('./modules/rbac/routes/admin-permissions.routes');
const adminStaffRoutes = require('./modules/staff/routes/admin-staff.routes');
const manageTeamRoutes = require('./modules/staff/routes/manage-team.routes');
const customerBookingsRoutes = require('./modules/bookings/routes/customer-bookings.routes');
const adminBookingsRoutes = require('./modules/bookings/routes/admin-bookings.routes');
const webhookPaymentsRoutes = require('./modules/payments/routes/webhook-payments.routes');
const customerPaymentsRoutes = require('./modules/payments/routes/customer-payments.routes');
const adminPaymentsRoutes = require('./modules/payments/routes/admin-payments.routes');
const customerCancellationsRoutes = require('./modules/cancellations/routes/customer-cancellations.routes');
const adminCancellationsRoutes = require('./modules/cancellations/routes/admin-cancellations.routes');
const customerToursRoutes = require('./modules/tours/routes/customer-tours.routes');
const adminToursRoutes = require('./modules/tours/routes/admin-tours.routes');
const categoryRoutes = require('./modules/tours/routes/category.routes');
const customerReviewsRoutes = require('./modules/reviews/routes/customer-reviews.routes');
const adminReviewsRoutes = require('./modules/reviews/routes/admin-reviews.routes');
const customerWishlistRoutes = require('./modules/wishlist/routes/customer-wishlist.routes');
const settingsRoutes = require('./modules/settings/routes/settings.routes');
const homeBannerRoutes = require('./modules/home/routes/home-banner.routes');
const pageBannerRoutes = require('./modules/home/routes/page-banner.routes');
const featuredDestinationRoutes = require('./modules/home/routes/featured-destination.routes');
const adminAuditRoutes = require('./modules/audit/routes/admin-audit.routes');
const adminEmailsRoutes = require('./modules/emails/routes/admin-emails.routes');
const customerNewsletterRoutes = require('./modules/emails/routes/customer-newsletter.routes');
const uploadRoutes = require('./modules/upload/upload.routes');
const errorHandlerMiddleware = require('./common/middlewares/error-handler.middleware');

const app = express();

// Cấu hình các Middleware cơ bản (CORS, JSON Parser, URL-encoded Parser)
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Đăng ký tập trung các API Routes
app.use('/api', routes);
// Alias chuẩn v1 cho module mới (Zero-Downtime Aliasing - Q6)
app.use('/api/v1/admin/dashboard', adminDashboardRoutes);
app.use('/api/v1/customer/news', customerNewsRoutes);
app.use('/api/v1/admin/news', adminNewsRoutes);
app.use('/api/v1/admin/news-categories', adminNewsCategoryRoutes);
app.use('/api/v1/customer/promotions', customerPromotionsRoutes);
app.use('/api/v1/admin/promotions', adminPromotionsRoutes);
app.use('/api/v1/customer/support', customerSupportRoutes);
app.use('/api/v1/admin/support', adminSupportRoutes);
app.use('/api/v1/customer/departures', customerDeparturesRoutes);
app.use('/api/v1/admin/departures', adminDeparturesRoutes);
app.use('/api/v1/customer/cart', customerCartRoutes);
app.use('/api/v1/customer/notifications', customerNotificationsRoutes);
app.use('/api/v1/admin/notifications', adminNotificationsRoutes);
app.use('/api/v1/customer/journeys', customerJourneysRoutes);
app.use('/api/v1/admin/journeys', adminJourneysRoutes);
app.use('/api/v1/admin', adminGuidesRoutes);
app.use('/api/v1/customer/albums', customerAlbumsRoutes);
app.use('/api/v1/admin/albums', adminAlbumsRoutes);
app.use('/api/v1/admin/souvenirs', adminCardsRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/customer/profile', customerProfileRoutes.v1Router);
app.use('/api/v1/admin/customers', adminCustomersRoutes);
app.use('/api/v1/admin/departments', adminDepartmentsRoutes);
app.use('/api/v1/admin/permissions', adminPermissionsRoutes);
app.use('/api/v1/admin/staff', adminStaffRoutes);
app.use('/api/v1/admin/manage', manageTeamRoutes);
app.use('/api/v1/customer/bookings', customerBookingsRoutes);
app.use('/api/v1/admin/bookings', adminBookingsRoutes);
app.use('/api/v1/webhooks/zalopay', webhookPaymentsRoutes);
app.use('/api/v1/customer/payments', customerPaymentsRoutes);
app.use('/api/v1/admin/payments', adminPaymentsRoutes);
app.use('/api/v1/customer/cancellations', customerCancellationsRoutes);
app.use('/api/v1/admin/cancellations', adminCancellationsRoutes);
app.use('/api/v1/customer/tours', customerDeparturesRoutes.tourNestedRouter);
app.use('/api/v1/customer/tours', customerToursRoutes);
app.use('/api/v1/admin/tours', adminDeparturesRoutes.tourNestedRouter);
app.use('/api/v1/admin/tours', adminToursRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/customer/reviews', customerReviewsRoutes);
app.use('/api/v1/admin/reviews', adminReviewsRoutes);
app.use('/api/v1/customer/wishlist', customerWishlistRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1/home-banners', homeBannerRoutes);
app.use('/api/v1/page-banners', pageBannerRoutes);
app.use('/api/v1/featured-destinations', featuredDestinationRoutes);
app.use('/api/v1/admin/audit-logs', adminAuditRoutes);
app.use('/api/v1/admin/emails', adminEmailsRoutes);
app.use('/api/v1/customer/newsletter', customerNewsletterRoutes);
app.use('/api/v1/upload', uploadRoutes);

// Route Health Check để kiểm tra trạng thái hoạt động của Server
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Middleware xử lý lỗi tập trung (Error Handler Middleware - phải đặt sau tất cả các routes)
app.use(errorHandlerMiddleware);

module.exports = app;
