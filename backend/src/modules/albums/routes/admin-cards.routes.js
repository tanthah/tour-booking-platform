const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const { requireStaffOrAdmin } = require('../../../common/middlewares/role.middleware');
const requirePermission = require('../../../common/middlewares/permission.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const souvenirCardController = require('../controllers/souvenir-card.controller');
const cardAdminController = require('../controllers/card-admin.controller');
const cardEmailController = require('../controllers/card-email.controller');
const {
  createCardValidation,
  updateCardValidation,
  adminReviewValidation,
  adminRevisionValidation,
  adminRevokeValidation,
} = require('../validations/albums.validation');

const staffGuard = [authenticate, requireStaffOrAdmin];

// ============ ADMIN REVIEW / WORKFLOW & EMAIL ============

router.get(
  '/admin/pending-reviews',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_REVIEW),
  cardAdminController.getPendingReviews
);

router.post(
  '/cards/:cardId/approve',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_REVIEW),
  adminReviewValidation,
  validate,
  cardAdminController.approveCard
);

router.post(
  '/cards/:cardId/request-revision',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_REVIEW),
  adminRevisionValidation,
  validate,
  cardAdminController.requestRevision
);

router.post(
  '/cards/:cardId/publish',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_PUBLISH),
  cardAdminController.publishCard
);

router.post(
  '/albums/:albumId/cards/publish',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_PUBLISH),
  cardAdminController.batchPublish
);

router.post(
  '/cards/:cardId/revoke',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_REVOKE),
  adminRevokeValidation,
  validate,
  cardAdminController.revokeCard
);

router.post(
  '/cards/:cardId/resend-email',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_EMAIL_RESEND),
  cardEmailController.resendCardEmail
);

router.get(
  '/cards/:cardId/email-logs',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_VIEW),
  cardEmailController.getCardEmailLogs
);

// ============ STAFF CARD EDITOR ============

router.post(
  '/cards',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_CREATE),
  createCardValidation,
  validate,
  souvenirCardController.createCard
);

router.post(
  '/albums/:albumId/cards/batch',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_CREATE),
  souvenirCardController.batchCreateCards
);

router.get(
  '/cards/:cardId',
  ...staffGuard,
  requirePermission([PERMISSIONS.SOUVENIR_CARD_VIEW, PERMISSIONS.SOUVENIR_CARD_UPDATE]),
  souvenirCardController.getCardDetail
);

router.put(
  '/cards/:cardId',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_UPDATE),
  updateCardValidation,
  validate,
  souvenirCardController.updateCard
);

router.get(
  '/cards/:cardId/preview',
  ...staffGuard,
  requirePermission([PERMISSIONS.SOUVENIR_CARD_PREVIEW, PERMISSIONS.SOUVENIR_CARD_VIEW]),
  souvenirCardController.previewCard
);

router.get(
  '/albums/:albumId/cards',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_VIEW),
  souvenirCardController.getAlbumCards
);

router.post(
  '/cards/:cardId/submit-review',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW),
  souvenirCardController.submitReview
);

router.post(
  '/albums/:albumId/cards/submit-review',
  ...staffGuard,
  requirePermission(PERMISSIONS.SOUVENIR_CARD_SUBMIT_REVIEW),
  souvenirCardController.batchSubmitReview
);

module.exports = router;
