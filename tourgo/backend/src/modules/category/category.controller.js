const categoryService = require('./category.service');
const ApiResponse = require('../../common/utils/api-response');
const asyncHandler = require('../../common/utils/async-handler');

 /**
  * Controller: Tạo danh mục mới
  * HTTP Method: POST /api/categories
  */
 const createCategory = asyncHandler(async (req, res) => {
   const category = await categoryService.createCategory(req.body);
   ApiResponse.success(res, 201, 'Tạo danh mục thành công', category);
 });

 /**
  * Controller: Lấy danh sách tất cả danh mục (có phân trang, lọc, tìm kiếm)
  * HTTP Method: GET /api/categories
  */
 const getAllCategories = asyncHandler(async (req, res) => {
   const result = await categoryService.getAllCategories(req.query);
   ApiResponse.success(res, 200, 'Lấy danh sách danh mục thành công', result);
 });

 /**
  * Controller: Lấy danh sách danh mục đang hoạt động (dùng cho dropdown)
  * HTTP Method: GET /api/categories/active
  */
 const getActiveCategories = asyncHandler(async (req, res) => {
   const categories = await categoryService.getActiveCategories();
   ApiResponse.success(res, 200, 'Lấy danh sách danh mục hoạt động thành công', categories);
 });

 /**
  * Controller: Lấy chi tiết danh mục theo ID
  * HTTP Method: GET /api/categories/:id
  */
 const getCategoryById = asyncHandler(async (req, res) => {
   const category = await categoryService.getCategoryById(req.params.id);
   ApiResponse.success(res, 200, 'Lấy chi tiết danh mục thành công', category);
 });

 /**
  * Controller: Cập nhật thông tin danh mục
  * HTTP Method: PUT /api/categories/:id
  */
 const updateCategory = asyncHandler(async (req, res) => {
   const category = await categoryService.updateCategory(req.params.id, req.body);
   ApiResponse.success(res, 200, 'Cập nhật danh mục thành công', category);
 });

 /**
  * Controller: Xóa mềm danh mục
  * HTTP Method: DELETE /api/categories/:id
  */
 const deleteCategory = asyncHandler(async (req, res) => {
   const result = await categoryService.softDeleteCategory(req.params.id);
   ApiResponse.success(res, 200, result.message, null);
 });

 module.exports = {
   createCategory,
   getAllCategories,
   getActiveCategories,
   getCategoryById,
   updateCategory,
   deleteCategory,
 };

