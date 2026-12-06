const express = require('express');
const router = express.Router();
const customerPromotionsRoutes = require('./customer-promotions.routes');
const adminPromotionsRoutes = require('./admin-promotions.routes');

// Router ghép tương thích ngược cho mount hiện tại tại /api/coupons
router.use('/admin', adminPromotionsRoutes);
router.use('/', customerPromotionsRoutes);

module.exports = router;
