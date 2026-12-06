const categoryService = require('../services/category.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  ApiResponse.success(res, 201, 'Tạo danh mục thành công', category);
});

const getAllCategories = asyncHandler(async (req, res) => {
  const result = await categoryService.getAllCategories(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách danh mục thành công', result);
});

const getActiveCategories = asyncHandler(async (req, res) => {
  const categories = await categoryService.getActiveCategories();
  ApiResponse.success(res, 200, 'Lấy danh sách danh mục hoạt động thành công', categories);
});

const getCategoryById = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết danh mục thành công', category);
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  ApiResponse.success(res, 200, 'Cập nhật danh mục thành công', category);
});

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
