const mongoose = require('mongoose');
// Đảm bảo biến môi trường đã được nạp trước khi đọc MONGO_URI
require('./app.config');

const MONGO_URI = process.env.MONGO_URI;

/**
 * Thực hiện kết nối tới MongoDB Database bằng Mongoose ODM
 */
const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || MONGO_URI;
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

connectDB.MONGO_URI = MONGO_URI;

module.exports = connectDB;
