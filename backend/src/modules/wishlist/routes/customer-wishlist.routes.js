const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireCustomer } = require('../../../common/middlewares/role.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const customerWishlistController = require('../controllers/customer-wishlist.controller');
const { tourIdValidation } = require('../validations/wishlist.validation');

router.use(authenticate, requireCustomer);

router.get('/', customerWishlistController.getWishlist);
router.put('/:tourId', tourIdValidation, validate, customerWishlistController.addTour);
router.delete('/:tourId', tourIdValidation, validate, customerWishlistController.removeTour);

module.exports = router;
