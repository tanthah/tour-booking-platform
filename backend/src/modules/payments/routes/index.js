const express = require('express');
const router = express.Router();
const webhookPaymentsRoutes = require('./webhook-payments.routes');
const adminPaymentsRoutes = require('./admin-payments.routes');
const customerPaymentsRoutes = require('./customer-payments.routes');

// Mounted tại /api/payments (giữ nguyên 100% đường dẫn tương thích ngược):
// - POST /api/payments/zalopay/callback
// - POST /api/payments/admin/refunds/:cancellationId
// - POST /api/payments/zalopay/create
// - GET  /api/payments/order/:orderId
// - GET  /api/payments/:paymentId/status
router.use('/zalopay', webhookPaymentsRoutes);
router.use('/admin', adminPaymentsRoutes);
router.use('/', customerPaymentsRoutes);

module.exports = router;
