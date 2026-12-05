const mongoose = require('mongoose');
const { getDatabaseConfig } = require('../../config/database.config');

/**
 * Thực hiện kết nối tới MongoDB Database bằng Mongoose ODM
 * @param {string} [overrideUri] - URI tùy chọn dùng cho script hoặc test
 * @returns {Promise<typeof mongoose>}
 */
const connectDB = async (overrideUri) => {
  try {
    const { uri, options } = getDatabaseConfig();
    const targetUri = overrideUri || uri;
    const conn = await mongoose.connect(targetUri, options);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

/**
 * Đóng kết nối Mongoose an toàn (hữu ích cho graceful shutdown và test)
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  mongoose,
};
