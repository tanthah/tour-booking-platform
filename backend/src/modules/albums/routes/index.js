const express = require('express');
const router = express.Router();

const customerAlbumsRoutes = require('./customer-albums.routes');
const adminCardsRoutes = require('./admin-cards.routes');
const adminAlbumsRoutes = require('./admin-albums.routes');

// Routes khách hàng (xem thiệp, xem & tải ảnh cá nhân được gắn riêng — CRIT-04)
router.use('/', customerAlbumsRoutes);

// Routes duyệt, quản trị & biên tập thiệp điện tử (Staff/Admin)
router.use('/', adminCardsRoutes);

// Routes quản lý Album & ảnh (giữ nguyên cả 2 mount /albums và / để tương thích ngược)
router.use('/albums', adminAlbumsRoutes);
router.use('/', adminAlbumsRoutes);

module.exports = router;
