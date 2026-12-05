const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { connectDB } = require('./infrastructure/database/mongoose');
const { PORT, FRONTEND_URL } = require('./config/app.config');
const { validateEnv } = require('./config/env.validation');
const { initSocket } = require('./infrastructure/realtime/socket');
const { startScheduler } = require('./infrastructure/scheduler/scheduler');
const notificationService = require('./modules/notifications/services/notification.service');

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

    // 6. Khởi tạo Socket.IO tập trung (1 middleware JWT/RBAC duy nhất + Journey & Notification gateways)
    initSocket(io);

    // 7. Đồng bộ io cho Notification Service (ủy quyền sang notifications.gateway)
    notificationService.setIO(io);

    // 8. Khởi động HTTP Server & tầng Scheduler tập trung
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      startScheduler();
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
