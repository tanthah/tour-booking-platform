const { body, param } = require('express-validator');
const validate = require('../../../common/middlewares/validate.middleware');

const idParamValidation = [
  param('id').isMongoId().withMessage('ID không hợp lệ'),
  validate,
];

const userIdParamValidation = [
  param('userId').isMongoId().withMessage('User ID không hợp lệ'),
  validate,
];

const createDepartmentValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Tên phòng ban là bắt buộc')
    .isLength({ max: 100 })
    .withMessage('Tên phòng ban tối đa 100 ký tự'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Mã phòng ban là bắt buộc')
    .matches(/^[a-z0-9_]+$/)
    .withMessage('Mã phòng ban chỉ chứa chữ thường, số và dấu gạch dưới'),
  body('description').optional().trim().isLength({ max: 500 }),
  body('allowed_permissions').optional().isArray(),
  body('head_permissions').optional().isArray(),
  validate,
];

const updateDepartmentValidation = [
  param('id').isMongoId().withMessage('ID phòng ban không hợp lệ'),
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('code')
    .optional()
    .trim()
    .matches(/^[a-z0-9_]+$/)
    .withMessage('Mã phòng ban chỉ chứa chữ thường, số và dấu gạch dưới'),
  body('description').optional().trim().isLength({ max: 500 }),
  validate,
];

const updateDepartmentStatusValidation = [
  param('id').isMongoId().withMessage('ID phòng ban không hợp lệ'),
  body('is_active').isBoolean().withMessage('Trạng thái is_active phải là boolean'),
  validate,
];

const updateDepartmentPermissionsValidation = [
  param('id').isMongoId().withMessage('ID phòng ban không hợp lệ'),
  body('allowed_permissions').optional().isArray().withMessage('allowed_permissions phải là mảng'),
  body('head_permissions').optional().isArray().withMessage('head_permissions phải là mảng'),
  validate,
];

const updateDepartmentPresetsValidation = [
  param('id').isMongoId().withMessage('ID phòng ban không hợp lệ'),
  body('presets').isArray().withMessage('presets phải là mảng'),
  validate,
];

const setDepartmentHeadValidation = [
  param('id').isMongoId().withMessage('ID phòng ban không hợp lệ'),
  body('user_id')
    .optional({ nullable: true })
    .custom((val) => val === null || /^[0-9a-fA-F]{24}$/.test(val))
    .withMessage('user_id phải là ObjectId hợp lệ hoặc null'),
  validate,
];

const setAdminOverridesValidation = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
  body('overrides').isArray().withMessage('overrides phải là mảng'),
  body('reason').trim().isLength({ min: 10 }).withMessage('Lý do phải tối thiểu 10 ký tự'),
  validate,
];

const updateMemberPermissionsValidation = [
  param('userId').isMongoId().withMessage('User ID không hợp lệ'),
  body('grant').optional().isArray().withMessage('grant phải là mảng'),
  body('revoke').optional().isArray().withMessage('revoke phải là mảng'),
  body('reason').trim().isLength({ min: 10 }).withMessage('Lý do phải tối thiểu 10 ký tự'),
  validate,
];

const applyPresetValidation = [
  param('userId').isMongoId().withMessage('User ID không hợp lệ'),
  body('reason').trim().isLength({ min: 10 }).withMessage('Lý do phải tối thiểu 10 ký tự'),
  validate,
];

module.exports = {
  idParamValidation,
  userIdParamValidation,
  createDepartmentValidation,
  updateDepartmentValidation,
  updateDepartmentStatusValidation,
  updateDepartmentPermissionsValidation,
  updateDepartmentPresetsValidation,
  setDepartmentHeadValidation,
  setAdminOverridesValidation,
  updateMemberPermissionsValidation,
  applyPresetValidation,
};
