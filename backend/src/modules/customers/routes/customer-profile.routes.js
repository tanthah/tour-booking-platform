const express = require('express');
const customerProfileController = require('../controllers/customer-profile.controller');
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { upload } = require('../../../infrastructure/storage/upload.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { updateProfileValidation } = require('../validations/customers.validation');

// Router tương thích ngược mount tại /api/auth (/me, /me/avatar)
const legacyRouter = express.Router();
legacyRouter.get('/me', authenticate, customerProfileController.getProfile);
legacyRouter.patch(
  '/me',
  authenticate,
  upload.single('avatar'),
  updateProfileValidation,
  validate,
  customerProfileController.updateProfile
);
legacyRouter.patch(
  '/me/avatar',
  authenticate,
  upload.single('avatar'),
  customerProfileController.updateAvatar
);

// Router chuẩn v1 mount tại /api/v1/customer/profile (/, /avatar)
const v1Router = express.Router();
v1Router.get('/', authenticate, customerProfileController.getProfile);
v1Router.patch(
  '/',
  authenticate,
  upload.single('avatar'),
  updateProfileValidation,
  validate,
  customerProfileController.updateProfile
);
v1Router.patch(
  '/avatar',
  authenticate,
  upload.single('avatar'),
  customerProfileController.updateAvatar
);

legacyRouter.v1Router = v1Router;

module.exports = legacyRouter;
