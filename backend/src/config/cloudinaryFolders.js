/**
 * Cấu hình tập trung cây thư mục lưu ảnh trên Cloudinary cho dự án TourGo.
 * Tất cả thư mục con đều nằm dưới thư mục gốc 'tour-booking'.
 */

const CLOUDINARY_ROOT = 'tour-booking';

const CLOUDINARY_FOLDERS = Object.freeze({
  DEFAULT: CLOUDINARY_ROOT,
  AVATARS: `${CLOUDINARY_ROOT}/avatars`,
  TOURS: `${CLOUDINARY_ROOT}/tours`,
  ARTICLES: `${CLOUDINARY_ROOT}/articles`,
  SOUVENIRS: `${CLOUDINARY_ROOT}/souvenirs`,
  REVIEWS: `${CLOUDINARY_ROOT}/reviews`,
  CATEGORIES: `${CLOUDINARY_ROOT}/categories`,
  BANNERS: `${CLOUDINARY_ROOT}/banners`,
  DESTINATIONS: `${CLOUDINARY_ROOT}/destinations`,
  SETTINGS: `${CLOUDINARY_ROOT}/settings`,
});

const FOLDER_WHITELIST = Object.freeze({
  avatars: CLOUDINARY_FOLDERS.AVATARS,
  tours: CLOUDINARY_FOLDERS.TOURS,
  articles: CLOUDINARY_FOLDERS.ARTICLES,
  souvenirs: CLOUDINARY_FOLDERS.SOUVENIRS,
  reviews: CLOUDINARY_FOLDERS.REVIEWS,
  categories: CLOUDINARY_FOLDERS.CATEGORIES,
  banners: CLOUDINARY_FOLDERS.BANNERS,
  destinations: CLOUDINARY_FOLDERS.DESTINATIONS,
  settings: CLOUDINARY_FOLDERS.SETTINGS,
});

/**
 * Chuẩn hóa và kiểm tra whitelist thư mục lưu ảnh từ client gửi lên.
 * Nếu không truyền folderKey -> trả về thư mục gốc 'tour-booking' (tương thích ngược).
 * Nếu truyền giá trị ngoài danh sách cho phép -> ném lỗi HTTP 400.
 *
 * @param {string|undefined|null} folderKey
 * @returns {string} Đường dẫn thư mục hợp lệ trên Cloudinary
 */
const resolveCloudinaryFolder = (folderKey) => {
  if (folderKey === undefined || folderKey === null || String(folderKey).trim() === '') {
    return CLOUDINARY_FOLDERS.DEFAULT;
  }

  const normalized = String(folderKey).trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(FOLDER_WHITELIST, normalized)) {
    return FOLDER_WHITELIST[normalized];
  }

  const validKeys = Object.keys(FOLDER_WHITELIST).join(', ');
  const error = new Error(`Thư mục lưu ảnh "${folderKey}" không hợp lệ. Chỉ chấp nhận: ${validKeys}`);
  error.statusCode = 400;
  throw error;
};

module.exports = {
  CLOUDINARY_ROOT,
  CLOUDINARY_FOLDERS,
  FOLDER_WHITELIST,
  resolveCloudinaryFolder,
};
