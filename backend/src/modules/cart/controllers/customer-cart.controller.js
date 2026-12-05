const cartService = require('../services/cart.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

/**
 * Controller: Lấy giỏ hàng hiện tại của user đang đăng nhập (lọc theo req.user._id chống IDOR)
 * HTTP Method: GET /api/cart | GET /api/v1/customer/cart
 */
const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  ApiResponse.success(res, 200, 'Lấy giỏ hàng thành công', cart);
});

/**
 * Controller: Thêm tour vào giỏ hàng (gộp nếu đã có cùng tour & đợt khởi hành)
 * HTTP Method: POST /api/cart/items | POST /api/v1/customer/cart/items
 */
const addItem = asyncHandler(async (req, res) => {
  const { tour_id } = req.body;
  const cart = await cartService.addItem(req.user._id, tour_id, req.body);
  ApiResponse.success(res, 200, 'Thêm tour vào giỏ hàng thành công', cart);
});

/**
 * Controller: Cập nhật số lượng hoặc ngày khởi hành của item trong giỏ hàng
 * HTTP Method: PATCH /api/cart/items/:itemId | PATCH /api/v1/customer/cart/items/:itemId
 */
const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.user._id, req.params.itemId, req.body);
  ApiResponse.success(res, 200, 'Cập nhật số lượng thành công', cart);
});

/**
 * Controller: Xóa item khỏi giỏ hàng
 * HTTP Method: DELETE /api/cart/items/:itemId | DELETE /api/v1/customer/cart/items/:itemId
 */
const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.itemId);
  ApiResponse.success(res, 200, 'Xóa tour khỏi giỏ hàng thành công', cart);
});

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
};
