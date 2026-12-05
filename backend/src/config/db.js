/**
 * Re-export tạm (Phase 1/2 -> xóa ở Phase 25).
 * Module mới hãy import { connectDB } từ ../infrastructure/database/mongoose
 * và { MONGO_URI, getDatabaseConfig } từ ./database.config.
 */
const { connectDB } = require('../infrastructure/database/mongoose');
const { MONGO_URI } = require('./database.config');

connectDB.MONGO_URI = MONGO_URI;

module.exports = connectDB;
