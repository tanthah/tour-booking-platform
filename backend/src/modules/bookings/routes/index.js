const express = require('express');
const router = express.Router();
const adminBookingsRoutes = require('./admin-bookings.routes');
const customerBookingsRoutes = require('./customer-bookings.routes');

// Giữ nguyên mount /api/orders/admin/* trước /:id để tránh trùng khớp route param
router.use('/admin', adminBookingsRoutes);
router.use('/', customerBookingsRoutes);

module.exports = router;
