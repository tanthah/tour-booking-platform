const { body, param } = require('express-validator');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  idParamValidation,
  userIdParamValidation,
  setAdminOverridesValidation,
  updateMemberPermissionsValidation,
  applyPresetValidation,
} = require('../../rbac/validations/rbac.validation');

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
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ min: 8 })
    .withMessage('Mật khẩu tạm phải có ít nhất 8 ký tự'),
  body('send_invite_email')
    .optional()
    .isBoolean()
    .withMessage('send_invite_email phải là giá trị boolean'),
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

module.exports = {
  idParamValidation,
  userIdParamValidation,
  createStaffByAdminValidation,
  createStaffByHeadValidation,
  assignDepartmentValidation,
  changeStatusValidation,
  setAdminOverridesValidation,
  updateMemberPermissionsValidation,
  applyPresetValidation,
};
