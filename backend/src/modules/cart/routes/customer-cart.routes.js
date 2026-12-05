const express = require('express');
const router = express.Router();
const customerCartController = require('../controllers/customer-cart.controller');
const { authenticate, authorize } = require('../../../common/middlewares/auth.middleware');
const validate = require('../../../common/middlewares/validate.middleware');
const {
  addItemValidation,
  updateItemValidation,
  removeItemValidation,
} = require('../validations/cart.validation');

// Tất cả route giỏ hàng đều yêu cầu đăng nhập (dữ liệu luôn lọc theo req.user._id từ JWT)
const auth = [authenticate, authorize('CUSTOMER', 'ADMIN', 'STAFF')];

// Lấy giỏ hàng hiện tại (kèm tạm tính do backend tính)
router.get('/', ...auth, customerCartController.getCart);

// Thêm tour vào giỏ hàng (gộp nếu đã có)
router.post('/items', ...auth, addItemValidation, validate, customerCartController.addItem);

// Cập nhật số lượng hoặc đợt khởi hành của item trong giỏ
router.patch('/items/:itemId', ...auth, updateItemValidation, validate, customerCartController.updateItem);

// Xóa tour khỏi giỏ hàng
router.delete('/items/:itemId', ...auth, removeItemValidation, validate, customerCartController.removeItem);

module.exports = router;
