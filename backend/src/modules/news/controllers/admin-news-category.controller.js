const newsCategoryService = require('../services/news-category.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

const getAllCategories = asyncHandler(async (req, res) => {
  const result = await newsCategoryService.getAllCategories(req.query);
  ApiResponse.success(res, 200, 'Lấy danh sách danh mục thành công', result);
});

const getActiveCategories = asyncHandler(async (req, res) => {
  const categories = await newsCategoryService.getActiveCategories();
  ApiResponse.success(res, 200, 'Lấy danh sách danh mục hoạt động thành công', categories);
});

const getCategoryById = asyncHandler(async (req, res) => {
  const category = await newsCategoryService.getCategoryById(req.params.id);
  ApiResponse.success(res, 200, 'Lấy chi tiết danh mục thành công', category);
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await newsCategoryService.createCategory(req.body);
  ApiResponse.success(res, 201, 'Tạo danh mục tin tức thành công', category);
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await newsCategoryService.updateCategory(req.params.id, req.body);
  ApiResponse.success(res, 200, 'Cập nhật danh mục thành công', category);
});

const toggleCategoryStatus = asyncHandler(async (req, res) => {
  const category = await newsCategoryService.toggleCategoryStatus(req.params.id, req.body.is_active);
  ApiResponse.success(res, 200, 'Thay đổi trạng thái danh mục thành công', category);
});

const deleteCategory = asyncHandler(async (req, res) => {
  await newsCategoryService.deleteCategory(req.params.id);
  ApiResponse.success(res, 200, 'Xóa danh mục thành công');
});

module.exports = {
  getAllCategories,
  getActiveCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  toggleCategoryStatus,
  deleteCategory,
};
