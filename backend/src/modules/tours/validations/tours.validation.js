const { body, param, query } = require('express-validator');

const createTourValidation = [
  body('code')
    .trim()
    .notEmpty().withMessage('Mã Tour là bắt buộc')
    .isLength({ max: 20 }).withMessage('Mã Tour không quá 20 ký tự'),

  body('title')
    .trim()
    .notEmpty().withMessage('Tên Tour là bắt buộc')
    .isLength({ min: 5, max: 255 }).withMessage('Tên Tour phải từ 5 đến 255 ký tự'),

  body('category_id')
    .notEmpty().withMessage('Danh mục Tour là bắt buộc')
    .isMongoId().withMessage('ID danh mục không hợp lệ'),

  body('category')
    .optional()
    .isIn(['DOMESTIC', 'INTERNATIONAL']).withMessage('Phân loại phải là DOMESTIC hoặc INTERNATIONAL'),

  body('region')
    .optional({ values: 'null' }),

  body('destination_location')
    .trim()
    .notEmpty().withMessage('Điểm đến là bắt buộc'),

  body('duration')
    .trim()
    .notEmpty().withMessage('Thời gian Tour là bắt buộc'),

  body('original_price')
    .notEmpty().withMessage('Giá gốc là bắt buộc')
    .isFloat({ min: 0 }).withMessage('Giá gốc phải là số >= 0'),

  body('discount_percent')
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage('Phần trăm giảm phải từ 0 đến 100'),

  body('price_child')
    .optional({ values: 'null' })
    .isFloat({ min: 0 }).withMessage('Giá trẻ em phải là số >= 0'),

  body('price_baby')
    .optional({ values: 'null' })
    .isFloat({ min: 0 }).withMessage('Giá em bé phải là số >= 0'),

  body('main_image')
    .trim()
    .notEmpty().withMessage('Ảnh đại diện Tour là bắt buộc'),

  body('main_image_public_id')
    .optional({ values: 'null' })
    .isString().withMessage('Public ID ảnh đại diện phải là chuỗi'),

  body('gallery')
    .optional()
    .isArray().withMessage('Thư viện ảnh phải là mảng'),

  body('gallery_public_ids')
    .optional()
    .isArray().withMessage('Danh sách Public ID thư viện ảnh phải là mảng'),

  body('content_html')
    .optional()
    .isString().withMessage('Nội dung chi tiết phải là chuỗi'),

  body('itinerary')
    .optional()
    .isArray().withMessage('Lịch trình phải là mảng'),

  body('itinerary.*.day_title')
    .optional()
    .trim()
    .notEmpty().withMessage('Tiêu đề ngày trong lịch trình là bắt buộc'),

  body('itinerary.*.description')
    .optional()
    .trim()
    .notEmpty().withMessage('Mô tả hoạt động trong lịch trình là bắt buộc'),

  body('itinerary.*.order')
    .optional()
    .isInt({ min: 0 }).withMessage('Thứ tự phải là số nguyên >= 0'),

  body('itinerary.*.images')
    .optional()
    .isArray().withMessage('Danh sách ảnh lịch trình phải là mảng'),

  body('itinerary.*.image_public_id')
    .optional({ values: 'null' })
    .isString().withMessage('Public ID ảnh lịch trình phải là chuỗi'),

  body('itinerary.*.images_public_ids')
    .optional()
    .isArray().withMessage('Danh sách Public ID ảnh lịch trình phải là mảng'),

  body('services_included')
    .optional()
    .isArray().withMessage('Dịch vụ bao gồm phải là mảng chuỗi'),

  body('services_excluded')
    .optional()
    .isArray().withMessage('Dịch vụ không bao gồm phải là mảng chuỗi'),

  body('special_conditions')
    .optional()
    .isString().withMessage('Điều kiện đặc biệt phải là chuỗi'),

  body('highlights')
    .optional()
    .isArray().withMessage('Điểm nổi bật phải là mảng chuỗi'),

  body('notes')
    .optional()
    .isString().withMessage('Lưu ý phải là chuỗi'),

  body('status')
    .optional()
    .isIn(['DRAFT', 'ACTIVE', 'INACTIVE'])
    .withMessage('Trạng thái Tour phải là DRAFT, ACTIVE hoặc INACTIVE'),
];

const updateTourValidation = [
  param('id')
    .isMongoId().withMessage('ID Tour không hợp lệ'),

  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 255 }).withMessage('Tên Tour phải từ 5 đến 255 ký tự'),

  body('category_id')
    .optional()
    .isMongoId().withMessage('ID danh mục không hợp lệ'),

  body('category')
    .optional()
    .isIn(['DOMESTIC', 'INTERNATIONAL']).withMessage('Phân loại phải là DOMESTIC hoặc INTERNATIONAL'),

  body('region')
    .optional({ values: 'null' }),

  body('destination_location')
    .optional()
    .trim()
    .notEmpty().withMessage('Điểm đến không được để trống'),

  body('duration')
    .optional()
    .trim()
    .notEmpty().withMessage('Thời gian Tour không được để trống'),

  body('original_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Giá gốc phải là số >= 0'),

  body('discount_percent')
    .optional()
    .isFloat({ min: 0, max: 100 }).withMessage('Phần trăm giảm phải từ 0 đến 100'),

  body('price_child')
    .optional({ values: 'null' })
    .isFloat({ min: 0 }).withMessage('Giá trẻ em phải là số >= 0'),

  body('price_baby')
    .optional({ values: 'null' })
    .isFloat({ min: 0 }).withMessage('Giá em bé phải là số >= 0'),

  body('main_image')
    .optional()
    .trim()
    .notEmpty().withMessage('Ảnh đại diện không được để trống'),

  body('main_image_public_id')
    .optional({ values: 'null' })
    .isString().withMessage('Public ID ảnh đại diện phải là chuỗi'),

  body('gallery')
    .optional()
    .isArray().withMessage('Thư viện ảnh phải là mảng'),

  body('gallery_public_ids')
    .optional()
    .isArray().withMessage('Danh sách Public ID thư viện ảnh phải là mảng'),

  body('content_html')
    .optional()
    .isString().withMessage('Nội dung chi tiết phải là chuỗi'),

  body('itinerary')
    .optional()
    .isArray().withMessage('Lịch trình phải là mảng'),

  body('services_included')
    .optional()
    .isArray().withMessage('Dịch vụ bao gồm phải là mảng chuỗi'),

  body('services_excluded')
    .optional()
    .isArray().withMessage('Dịch vụ không bao gồm phải là mảng chuỗi'),

  body('special_conditions')
    .optional()
    .isString().withMessage('Điều kiện đặc biệt phải là chuỗi'),

  body('highlights')
    .optional()
    .isArray().withMessage('Điểm nổi bật phải là mảng chuỗi'),

  body('notes')
    .optional()
    .isString().withMessage('Lưu ý phải là chuỗi'),

  body('status')
    .optional()
    .isIn(['DRAFT', 'ACTIVE', 'INACTIVE'])
    .withMessage('Trạng thái Tour phải là DRAFT, ACTIVE hoặc INACTIVE'),
];

const changeStatusValidation = [
  param('id')
    .isMongoId().withMessage('ID Tour không hợp lệ'),

  body('status')
    .trim()
    .notEmpty().withMessage('Trạng thái mới là bắt buộc')
    .isIn(['DRAFT', 'ACTIVE', 'INACTIVE'])
    .withMessage('Trạng thái Tour phải là DRAFT, ACTIVE hoặc INACTIVE'),
];

const tourIdValidation = [
  param('id')
    .isMongoId().withMessage('ID Tour không hợp lệ'),
];

const similarToursValidation = [
  param('id')
    .isMongoId().withMessage('ID Tour không hợp lệ'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 12 }).withMessage('Số lượng tour tương tự từ 1 đến 12'),
];

const listToursValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Trang phải là số nguyên >= 1'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Số lượng mỗi trang từ 1 đến 100'),

  query('category_id')
    .optional()
    .isMongoId().withMessage('ID danh mục không hợp lệ'),

  query('category')
    .optional(),

  query('region')
    .optional(),

  query('min_price')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 }).withMessage('Giá tối thiểu phải >= 0'),

  query('max_price')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 }).withMessage('Giá tối đa phải >= 0'),

  query('departure_date')
    .optional({ values: 'falsy' })
    .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Ngày khởi hành phải theo định dạng YYYY-MM-DD'),

  query('departure_location')
    .optional({ values: 'falsy' })
    .isString().trim().isLength({ max: 120 }).withMessage('Điểm đi không quá 120 ký tự'),

  query('sort')
    .optional()
    .isIn(['price_asc', 'price_desc', 'newest', 'popular', 'departure_date_asc'])
    .withMessage('Sắp xếp không hợp lệ'),
];

module.exports = {
  createTourValidation,
  updateTourValidation,
  changeStatusValidation,
  tourIdValidation,
  similarToursValidation,
  listToursValidation,
};
