const express = require('express');
const router = express.Router();
const customerToursRoutes = require('./customer-tours.routes');
const adminToursRoutes = require('./admin-tours.routes');

// Quan trọng: mount customerToursRoutes trước để /public, /public/:id/similar và /public/:id
// được khớp trước route /:id của adminToursRoutes.
router.use('/', customerToursRoutes);
router.use('/', adminToursRoutes);

module.exports = router;
