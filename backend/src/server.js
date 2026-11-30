const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { PORT } = require('./config/env');
const { expirePendingPayments } = require('./modules/payment/paymentRefund.service');
const { initJourneySocket } = require('./modules/journey/journeySocket.service');
const { initNotificationSocket } = require('./modules/notification/notificationSocket.service');
const notificationService = require('./modules/notification/notification.service');

// Kết nối MongoDB database và khởi động HTTP Express + Socket.IO server

// Frontend URL trên Vercel
const FRONTEND_UR = process.env.FRONTEND_UR;

// Khởi động Server
const startServer = async () => {
  try {
    // 1. Kiểm tra cấu hình môi trường
    if (!FRONTEND_UR) {
      throw new Error('CLIENT_URL chưa được cấu hình trong file .env');
    }

    // 2. Kết nối MongoDB
    await connectDB();

    // 3. Khởi tạo HTTP Server
    const server = http.createServer(app);

    // 4. Khởi tạo Socket.IO
    const io = new Server(server, {
      cors: {
        origin: CLIENT_URL,
        methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
        credentials: true
      }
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
      console.log('SERVER STARTED SUCCESSFULLY');
      console.log(`Port: ${PORT}`);
      console.log(`Frontend: ${CLIENT_URL}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log('Socket.IO: Enabled');
      console.log('MongoDB: Connected');

      // 10. Tự động xử lý giao dịch ZaloPay hết hạn
      setInterval(async () => {
        try {
          await expirePendingPayments();
        } catch (err) {
          console.error('[Payment Expire Error]:', err.message);
        }
      }, 60 * 1000);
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
