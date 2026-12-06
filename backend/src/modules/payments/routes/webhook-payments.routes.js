const express = require('express');
const router = express.Router();
const webhookPaymentsController = require('../controllers/webhook-payments.controller');

// IPN Callback từ ZaloPay Server (công khai — không dùng JWT, xác thực bằng HMAC-SHA256)
// Hỗ trợ cả /api/v1/webhooks/zalopay (POST /) và /api/payments/zalopay/callback (POST /callback)
router.post('/', webhookPaymentsController.handleZaloPayCallback);
router.post('/callback', webhookPaymentsController.handleZaloPayCallback);

module.exports = router;
