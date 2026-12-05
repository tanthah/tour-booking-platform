/**
 * Kiểm tra dữ liệu trùng (order_id, tour_id) trong collection reviews
 * trước khi áp dụng unique partial index. Không xóa hoặc sửa dữ liệu.
 */
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const Review = require('../../../modules/reviews/models/review.model');

async function checkReviewDuplicates() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('Thiếu biến môi trường MONGO_URI');
    }

    await mongoose.connect(process.env.MONGO_URI);

    const [total, withOrder, duplicates] = await Promise.all([
      Review.countDocuments({}),
      Review.countDocuments({ order_id: { $ne: null } }),
      Review.aggregate([
        { $match: { order_id: { $ne: null } } },
        {
          $group: {
            _id: { order_id: '$order_id', tour_id: '$tour_id' },
            count: { $sum: 1 },
            ids: { $push: '$_id' },
          },
        },
        { $match: { count: { $gt: 1 } } },
      ]),
    ]);

    console.log(
      JSON.stringify(
        {
          totalReviews: total,
          reviewsWithOrder: withOrder,
          duplicateGroups: duplicates.length,
          duplicates,
        },
        null,
        2
      )
    );
  } catch (error) {
    console.error('Lỗi kiểm tra dữ liệu review:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

checkReviewDuplicates();
