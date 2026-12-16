/**
 * Unit test offline cho PageBannerService (banner đơn 1 ảnh/trang cho Ưu đãi & Tin tức).
 */
const assert = require('assert');
const Module = require('module');

const deletedCalls = [];
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('cloudinary.service') || request.includes('storage/cloudinary.service')) {
    const actual = originalLoad.apply(this, arguments);
    return {
      ...actual,
      cleanupRemovedImages: async (oldEntries = [], newEntries = []) => {
        const newUrls = new Set(newEntries.map((e) => e.url).filter(Boolean));
        for (const oldItem of oldEntries) {
          if (oldItem?.url && !newUrls.has(oldItem.url) && oldItem.public_id) {
            deletedCalls.push(oldItem.public_id);
          }
        }
      },
      safeDeleteFromCloudinary: async (publicId) => {
        if (publicId) deletedCalls.push(publicId);
      },
    };
  }
  return originalLoad.apply(this, arguments);
};

const PageBanner = require('../src/modules/home/models/pageBanner.model');
const pageBannerService = require('../src/modules/home/services/page-banner.service');

async function runTests() {
  const store = new Map();

  PageBanner.findOne = (query) => {
    const exec = async () => {
      const doc = store.get(query.page_key) || null;
      if (!doc) return null;
      if (query.is_active !== undefined && doc.is_active !== query.is_active) {
        return null;
      }
      return {
        ...doc,
        save: async function saveMock() {
          const saved = {
            _id: this._id || `pb-${this.page_key}`,
            page_key: this.page_key,
            image_url: this.image_url,
            image_public_id: this.image_public_id,
            is_active: this.is_active,
          };
          store.set(this.page_key, saved);
          Object.assign(this, saved);
          return this;
        },
        deleteOne: async function deleteOneMock() {
          store.delete(this.page_key);
        },
      };
    };
    return {
      lean: exec,
      then: (resolve, reject) => exec().then(resolve, reject),
    };
  };

  PageBanner.find = () => ({
    sort: () => ({
      lean: async () => Array.from(store.values()),
    }),
  });

  // Override save on prototype for newly constructed PageBanner
  const origSave = PageBanner.prototype.save;
  PageBanner.prototype.save = async function mockNewSave() {
    const saved = {
      _id: `pb-${this.page_key}`,
      page_key: this.page_key,
      image_url: this.image_url,
      image_public_id: this.image_public_id,
      is_active: this.is_active,
    };
    store.set(this.page_key, saved);
    Object.assign(this, saved);
    return this;
  };

  try {
    // 1. Reject invalid pageKey
    await assert.rejects(
      () => pageBannerService.getPublicPageBanner('tours'),
      (err) => err.statusCode === 400
    );
    await assert.rejects(
      () => pageBannerService.upsertPageBanner('home', { image_url: 'https://x.com/a.jpg' }),
      (err) => err.statusCode === 400
    );
    console.log('PASS [1]: Từ chối pageKey không hợp lệ với HTTP 400');

    // 2. Require image_url when creating
    await assert.rejects(
      () => pageBannerService.upsertPageBanner('promotions', { image_url: '' }),
      (err) => err.statusCode === 400
    );
    console.log('PASS [2]: Bắt buộc ảnh banner khi tạo mới');

    // 3. Upsert single image for promotions and replace cleans up old image
    const created = await pageBannerService.upsertPageBanner('promotions', {
      image_url: 'https://res.cloudinary.com/demo/image/upload/v1/tour-booking/banners/promo1.jpg',
      image_public_id: 'tour-booking/banners/promo1',
      is_active: true,
    });
    assert.strictEqual(created.page_key, 'promotions');
    assert.strictEqual(store.size, 1);

    deletedCalls.length = 0;
    const updated = await pageBannerService.upsertPageBanner('promotions', {
      image_url: 'https://res.cloudinary.com/demo/image/upload/v2/tour-booking/banners/promo2.jpg',
      image_public_id: 'tour-booking/banners/promo2',
      is_active: true,
    });
    assert.strictEqual(updated.image_public_id, 'tour-booking/banners/promo2');
    assert.deepStrictEqual(deletedCalls, ['tour-booking/banners/promo1']);
    console.log('PASS [3]: Cập nhật ảnh mới cho trang ghi đè đúng 1 bản ghi và dọn ảnh cũ');

    // 4. Hidden banner returns null on public endpoint
    await pageBannerService.upsertPageBanner('promotions', { is_active: false });
    const hiddenPublic = await pageBannerService.getPublicPageBanner('promotions');
    assert.strictEqual(hiddenPublic, null);
    console.log('PASS [4]: Banner đang ẩn trả về null ở API public');

    // 5. Delete removes record and deletes Cloudinary image
    deletedCalls.length = 0;
    await pageBannerService.deletePageBanner('promotions');
    assert.strictEqual(store.size, 0);
    assert.deepStrictEqual(deletedCalls, ['tour-booking/banners/promo2']);
    console.log('PASS [5]: Xóa banner tùy chỉnh dọn sạch DB và Cloudinary');

    console.log('\n✅ Tất cả kiểm thử PageBannerService đều PASS!');
  } finally {
    PageBanner.prototype.save = origSave;
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
