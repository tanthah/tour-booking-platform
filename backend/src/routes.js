const express = require('express');
const router = express.Router();

// Import router của các sub-module
const authRoutes = require('./modules/auth/routes/auth.routes');
const customerProfileRoutes = require('./modules/customers/routes/customer-profile.routes');
const tourRoutes = require('./modules/tours/routes/tours.routes');
const customerDeparturesRoutes = require('./modules/departures/routes/customer-departures.routes');
const adminDeparturesRoutes = require('./modules/departures/routes/admin-departures.routes');
const categoryRoutes = require('./modules/tours/routes/category.routes');
const uploadRoutes = require('./modules/upload/upload.routes');
const cartRoutes = require('./modules/cart/routes/customer-cart.routes');
const orderRoutes = require('./modules/bookings/routes');
const settingRoutes = require('./modules/settings/routes/settings.routes');
const couponRoutes = require('./modules/promotions/routes/promotions.routes');
const paymentRoutes = require('./modules/payments/routes');
const articleRoutes = require('./modules/news/routes/customer-news.routes');
const reviewRoutes = require('./modules/reviews/routes/reviews.routes');
const adminRoutes = require('./modules/admin/admin.routes');
const manageTeamRoutes = require('./modules/staff/routes/manage-team.routes');
const journeyRoutes = require('./modules/journeys/routes/customer-journeys.routes');
const souvenirRoutes = require('./modules/albums/routes');
const notificationRoutes = require('./modules/notifications/routes/notifications.routes');
const wishlistRoutes = require('./modules/wishlist/routes/customer-wishlist.routes');
const homeBannerRoutes = require('./modules/home/routes/home-banner.routes');
const pageBannerRoutes = require('./modules/home/routes/page-banner.routes');
const featuredDestinationRoutes = require('./modules/home/routes/featured-destination.routes');
const supportRoutes = require('./modules/support/routes');
const customerNewsletterRoutes = require('./modules/emails/routes/customer-newsletter.routes');

// Đăng ký các Endpoint phân hệ Authentication & Profile theo prefix /auth
router.use('/auth', authRoutes);
router.use('/auth', customerProfileRoutes);

// Đăng ký route lồng /:productId/departures* trước tourRoutes để /public không bị khớp bởi /:id
router.use('/tours', customerDeparturesRoutes.tourNestedRouter);
router.use('/tours', adminDeparturesRoutes.tourNestedRouter);

// Đăng ký các Endpoint phân hệ Tour theo prefix /tours
router.use('/tours', tourRoutes);

// Đăng ký các Endpoint Đợt khởi hành theo prefix /departures (dùng departure ID)
router.use('/departures', customerDeparturesRoutes);
router.use('/departures', adminDeparturesRoutes);

// Đăng ký các Endpoint phân hệ Danh mục theo prefix /categories
router.use('/categories', categoryRoutes);

// Đăng ký các Endpoint Upload ảnh theo prefix /upload
router.use('/upload', uploadRoutes);

// Đăng ký các Endpoint phân hệ Giỏ hàng theo prefix /cart
router.use('/cart', cartRoutes);

// Đăng ký các Endpoint phân hệ Đơn hàng theo prefix /orders
router.use('/orders', orderRoutes);

// Đăng ký các Endpoint phân hệ Cài đặt chung theo prefix /settings
router.use('/settings', settingRoutes);

// Đăng ký các Endpoint phân hệ Mã giảm giá theo prefix /coupons
router.use('/coupons', couponRoutes);

// Đăng ký các Endpoint phân hệ Thanh toán ZaloPay theo prefix /payments
router.use('/payments', paymentRoutes);

// Đăng ký các Endpoint phân hệ Tin tức du lịch theo prefix /articles
router.use('/articles', articleRoutes);

// Đăng ký các Endpoint phân hệ Đánh giá Tour theo prefix /reviews
router.use('/reviews', reviewRoutes);

// Đăng ký các Endpoint Quản trị phân quyền & tài khoản theo prefix /admin
router.use('/admin', adminRoutes);

// Đăng ký các Endpoint Ủy quyền & Quản trị nhóm cho Trưởng phòng theo prefix /manage
router.use('/manage', manageTeamRoutes);

// Đăng ký các Endpoint phân hệ Hành trình Tour (Tour Journey Tracking)
router.use('/journeys', journeyRoutes);

// Đăng ký các Endpoint phân hệ Thiệp điện tử & Album kỷ niệm chuyến đi
router.use('/souvenirs', souvenirRoutes);

// Đăng ký các Endpoint phân hệ Thông báo realtime
router.use('/notifications', notificationRoutes);

// Đăng ký API danh sách tour yêu thích của khách hàng
router.use('/wishlist', wishlistRoutes);

// Đăng ký API quản lý Banner trượt, Banner từng trang & Danh mục điểm đến Trang chủ
router.use('/home-banners', homeBannerRoutes);
router.use('/page-banners', pageBannerRoutes);
router.use('/featured-destinations', featuredDestinationRoutes);

// Đăng ký API các trang thông tin, FAQ và Liên hệ hỗ trợ
router.use('/support', supportRoutes);

// Đăng ký API đăng ký / hủy nhận bản tin khuyến mãi từ Footer
router.use('/newsletter', customerNewsletterRoutes);

module.exports = router;
