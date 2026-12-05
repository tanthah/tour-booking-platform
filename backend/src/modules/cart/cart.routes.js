const express = require('express');
const router = express.Router();
const cartController = require('./cart.controller');
const { authenticate, authorize } = require('../../common/middlewares/auth.middleware');
const validate = require('../../common/middlewares/validate.middleware');
const {
  addItemValidation,
  updateItemValidation,
  removeItemValidation,
} = require('./cart.validation');

// Tất cả route giỏ hàng đều yêu cầu đăng nhập với quyền CUSTOMER
const auth = [authenticate, authorize('CUSTOMER', 'ADMIN', 'STAFF')];

// Lấy giỏ hàng hiện tại (kèm tạm tính do backend tính)
router.get('/', ...auth, cartController.getCart);

// Thêm tour vào giỏ hàng (gộp nếu đã có)
router.post('/items', ...auth, addItemValidation, validate, cartController.addItem);

// Cập nhật số lượng item trong giỏ
router.patch('/items/:itemId', ...auth, updateItemValidation, validate, cartController.updateItem);

// Xóa tour khỏi giỏ hàng
router.delete('/items/:itemId', ...auth, removeItemValidation, validate, cartController.removeItem);

module.exports = router;
