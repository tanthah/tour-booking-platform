const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/database.config');
const { PORT, FRONTEND_URL } = require('./config/app.config');
const { validateEnv } = require('./config/env.validation');
const { PAYMENT } = require('./config/business.config');
const { expirePendingPayments } = require('./modules/payment/paymentRefund.service');
const { initJourneySocket } = require('./modules/journey/journeySocket.service');
const { initNotificationSocket } = require('./modules/notification/notificationSocket.service');
const notificationService = require('./modules/notification/notification.service');

// Kết nối MongoDB database và khởi động HTTP Express + Socket.IO server

const startServer = async () => {
  try {
    // 1. Kiểm tra fail-fast các biến môi trường bắt buộc
    const { warnings } = validateEnv();
    if (warnings.length > 0) {
      console.warn(`[Env Warning] Đang dùng mặc định cho: ${warnings.join(', ')}`);
    }

    const CLIENT_URL = process.env.FRONTEND_URL || FRONTEND_URL;

    // 2. Kết nối MongoDB
    await connectDB();

    // 3. Khởi tạo HTTP Server
    const server = http.createServer(app);

    // 4. Khởi tạo Socket.IO
    const io = new Server(server, {
      cors: {
        origin: CLIENT_URL,
        methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
        credentials: true,
      },
    });

    // 5. Gắn Socket.IO vào Express
    app.set('io', io);

    // 6. Khởi tạo Journey Socket
    initJourneySocket(io);

    // 7. Khởi tạo Notification Socket
    initNotificationSocket(io);

    // 8. Cấp io cho Notification Service
    notificationService.setIO(io);

    // 9. Khởi động HTTP Server
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);

      // 10. Tự động xử lý giao dịch ZaloPay hết hạn
      setInterval(async () => {
        try {
          await expirePendingPayments();
        } catch (err) {
          console.error('[Payment Expire Error]:', err.message);
        }
      }, PAYMENT.EXPIRE_JOB_INTERVAL_MS);
    });

    // Xử lý lỗi HTTP Server
    server.on('error', (error) => {
      console.error('[HTTP Server Error]:', error.message);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
