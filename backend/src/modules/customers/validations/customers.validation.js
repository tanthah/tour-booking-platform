const { body, param } = require('express-validator');

/**
 * Validation cập nhật hồ sơ cá nhân khách hàng (MED-04: PATCH /api/auth/me & /api/v1/customer/profile)
 */
const updateProfileValidation = [
  body('full_name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống')
    .isLength({ min: 2, max: 100 })
    .withMessage('Họ và tên phải từ 2 đến 100 ký tự'),

  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .matches(/^(0[35789])[0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ (phải đúng 10 số, VD: 0912345678)'),

  body('date_of_birth')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Ngày sinh không đúng định dạng (YYYY-MM-DD)')
    .custom((value) => {
      const dob = new Date(value);
      if (dob > new Date()) {
        throw new Error('Ngày sinh không được lớn hơn ngày hiện tại');
      }
      return true;
    }),

  body('gender')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(['MALE', 'FEMALE', 'OTHER'])
    .withMessage('Giới tính không hợp lệ (MALE, FEMALE, OTHER)'),

  body('id_number')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Số CCCD/Hộ chiếu không được vượt quá 20 ký tự'),

  body('address')
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Địa chỉ không được vượt quá 500 ký tự'),
];

const customerIdParamValidation = [
  param('id').isMongoId().withMessage('ID khách hàng không hợp lệ'),
];

const changeCustomerStatusValidation = [
  param('id').isMongoId().withMessage('ID khách hàng không hợp lệ'),
  body('status')
    .notEmpty()
    .withMessage('Trạng thái là bắt buộc')
    .isIn(['ACTIVE', 'INACTIVE', 'LOCKED'])
    .withMessage('Trạng thái không hợp lệ (ACTIVE, INACTIVE, LOCKED)'),
  body('reason')
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Lý do không được vượt quá 500 ký tự'),
];

module.exports = {
  updateProfileValidation,
  customerIdParamValidation,
  changeCustomerStatusValidation,
};
