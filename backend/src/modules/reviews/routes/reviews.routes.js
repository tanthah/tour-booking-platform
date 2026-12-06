const express = require('express');
const router = express.Router();
const adminReviewsRoutes = require('./admin-reviews.routes');
const customerReviewsRoutes = require('./customer-reviews.routes');

// Router ghép giữ nguyên mount tương thích ngược tại /api/reviews
router.use('/admin', adminReviewsRoutes);
router.use('/', customerReviewsRoutes);

module.exports = router;
