/**
 * Unit test cho luồng khách hàng tải ảnh đánh giá vào thư mục tour-booking/reviews:
 * 1. Gửi đúng thư mục 'tour-booking/reviews' khi đủ điều kiện đơn COMPLETED
 * 2. Chặn tải ảnh lên Cloudinary nếu khách chưa đủ điều kiện đánh giá (0 lần gọi Cloudinary)
 * 3. Chặn khi vượt quá 5 ảnh (400)
 * 4. Tự động xóa ảnh vừa tải lên Cloudinary (rollback) nếu lưu Review vào DB thất bại
 */
const assert = require('assert');
const Module = require('module');
const mongoose = require('mongoose');

const uploadedCalls = [];
const deletedCalls = [];
let mockCanReview = true;
let mockDbShouldFail = false;
let createdReviewDoc = null;

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('upload.middleware') || request.includes('middlewares/upload.middleware')) {
    return {
      upload: { array: () => (req, res, next) => next() },
      uploadToCloudinary: async (buffer, folder) => {
        const idx = uploadedCalls.length + 1;
        uploadedCalls.push({ size: buffer.length, folder });
        return {
          secure_url: `https://res.cloudinary.com/demo/image/upload/v1700000000/${folder}/rev_${idx}.jpg`,
          public_id: `${folder}/rev_${idx}`,
        };
      },
      deleteFromCloudinary: async (publicId) => {
        deletedCalls.push(publicId);
        return { result: 'ok' };
      },
    };
  }
  return originalLoad.apply(this, arguments);
};

const Review = require('../src/modules/reviews/models/review.model');
const reviewService = require('../src/modules/reviews/services/review.service');

// Stub DB interactions trên reviewService & Review model
const fakeOrderId = new mongoose.Types.ObjectId();
const fakeTourId = new mongoose.Types.ObjectId();
const fakeUserId = new mongoose.Types.ObjectId();

reviewService.checkReviewEligibility = async () =>
  mockCanReview
    ? { canReview: true, eligibleOrderId: fakeOrderId, orderCode: 'ORD-TEST-01' }
    : { canReview: false, reason: 'NO_COMPLETED_ORDER', message: 'Chưa hoàn thành tour' };

Review.create = async (doc) => {
  if (mockDbShouldFail) {
    const err = new Error('Duplicate key');
    err.code = 11000;
    throw err;
  }
  createdReviewDoc = doc;
  return { _id: new mongoose.Types.ObjectId(), ...doc };
};

async function runTests() {
  const fakeFiles = [
    { buffer: Buffer.from('img1'), mimetype: 'image/jpeg' },
    { buffer: Buffer.from('img2'), mimetype: 'image/png' },
  ];

  // 1. Chặn tải ảnh khi chưa đủ điều kiện (không được gọi Cloudinary)
  mockCanReview = false;
  uploadedCalls.length = 0;
  await assert.rejects(
    () => reviewService.createReview(fakeUserId, { tour_id: fakeTourId, rating: 5, comment: 'Rất vui' }, fakeFiles),
    (err) => err.statusCode === 403
  );
  assert.strictEqual(uploadedCalls.length, 0);
  console.log('PASS [1]: Không gọi Cloudinary khi user chưa đủ điều kiện đánh giá');

  // 2. Chặn khi gửi quá 5 ảnh
  mockCanReview = true;
  const sixFiles = Array.from({ length: 6 }, () => ({ buffer: Buffer.from('x') }));
  await assert.rejects(
    () => reviewService.createReview(fakeUserId, { tour_id: fakeTourId, rating: 5, comment: 'Quá nhiều ảnh' }, sixFiles),
    (err) => err.statusCode === 400
  );
  assert.strictEqual(uploadedCalls.length, 0);
  console.log('PASS [2]: Từ chối >5 ảnh trước khi gọi Cloudinary');

  // 3. Tải ảnh thành công đúng thư mục tour-booking/reviews & lưu images + images_public_ids
  uploadedCalls.length = 0;
  deletedCalls.length = 0;
  mockDbShouldFail = false;
  const created = await reviewService.createReview(
    fakeUserId,
    { tour_id: fakeTourId, rating: 5, comment: 'Chuyến đi tuyệt vời!' },
    fakeFiles
  );
  assert.strictEqual(uploadedCalls.length, 2);
  assert.ok(uploadedCalls.every((c) => c.folder === 'tour-booking/reviews'));
  assert.strictEqual(created.images.length, 2);
  assert.deepStrictEqual(createdReviewDoc.images_public_ids, [
    'tour-booking/reviews/rev_1',
    'tour-booking/reviews/rev_2',
  ]);
  console.log('PASS [3]: Upload đúng vào tour-booking/reviews và lưu URL + public_id');

  // 4. Rollback xóa ảnh trên Cloudinary nếu Review.create thất bại (VD trùng E11000)
  uploadedCalls.length = 0;
  deletedCalls.length = 0;
  mockDbShouldFail = true;
  await assert.rejects(
    () => reviewService.createReview(fakeUserId, { tour_id: fakeTourId, rating: 4, comment: 'Thử rollback' }, fakeFiles),
    (err) => err.statusCode === 400
  );
  assert.strictEqual(uploadedCalls.length, 2);
  assert.deepStrictEqual(deletedCalls.sort(), [
    'tour-booking/reviews/rev_1',
    'tour-booking/reviews/rev_2',
  ]);
  console.log('PASS [4]: Tự động rollback xóa ảnh trên Cloudinary khi tạo Review lỗi');

  console.log('\n✅ Tất cả kiểm thử upload ảnh đánh giá đều PASS!');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
