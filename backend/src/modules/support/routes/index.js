const express = require('express');
const router = express.Router();
const adminSupportRoutes = require('./admin-support.routes');
const customerSupportRoutes = require('./customer-support.routes');

// Router ghép giữ nguyên mount tương thích ngược tại /api/support
router.use('/admin', adminSupportRoutes);
router.use('/', customerSupportRoutes);

module.exports = router;
