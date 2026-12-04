const { body, param } = require('express-validator');
const validate = require('../../../middlewares/validate.middleware');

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

const createStaffBaseRules = [
  body('full_name')
    .trim()
    .notEmpty()
    .withMessage('Họ và tên là bắt buộc')
    .isLength({ min: 2, max: 100 })
    .withMessage('Họ và tên phải từ 2 đến 100 ký tự'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email đăng nhập là bắt buộc')
    .isEmail()
    .withMessage('Email đăng nhập không hợp lệ'),
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Số điện thoại là bắt buộc')
    .matches(/^(0[35789])[0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ (VD: 0912345678)'),
  body('temp_password')
    .notEmpty()
    .withMessage('Mật khẩu tạm là bắt buộc')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu tạm phải có ít nhất 8 ký tự'),
  body('reason')
    .trim()
    .isLength({ min: 10 })
    .withMessage('Lý do tạo tài khoản phải tối thiểu 10 ký tự'),
];

const createStaffByAdminValidation = [
  ...createStaffBaseRules,
  body('department_id').isMongoId().withMessage('Phòng ban là bắt buộc và phải hợp lệ'),
  body('position').optional().isIn(['HEAD', 'MEMBER']).withMessage('Chức vụ chỉ nhận HEAD hoặc MEMBER'),
  validate,
];

const createStaffByHeadValidation = [...createStaffBaseRules, validate];

const assignDepartmentValidation = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
  body('action').optional().isIn(['ASSIGN', 'REVOKE_STAFF']).withMessage('action không hợp lệ'),
  body('department_id')
    .optional({ nullable: true })
    .custom((val) => val === null || val === '' || /^[0-9a-fA-F]{24}$/.test(val))
    .withMessage('department_id không hợp lệ'),
  body('position').optional().isIn(['HEAD', 'MEMBER']).withMessage('position không hợp lệ'),
  body('reason').trim().isLength({ min: 10 }).withMessage('Lý do phải tối thiểu 10 ký tự'),
  validate,
];

const changeStatusValidation = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
  body('status').isIn(['ACTIVE', 'INACTIVE', 'LOCKED']).withMessage('Trạng thái không hợp lệ'),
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
  createStaffByAdminValidation,
  createStaffByHeadValidation,
  assignDepartmentValidation,
  changeStatusValidation,
  setAdminOverridesValidation,
  updateMemberPermissionsValidation,
  applyPresetValidation,
};
