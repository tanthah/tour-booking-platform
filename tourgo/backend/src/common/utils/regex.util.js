/**
 * Tiện ích xử lý chuỗi biểu thức chính quy an toàn (chống lỗi cú pháp MongoDB $regex và ReDoS).
 */

const REGEX_SPECIAL_CHARS = /[.*+?^${}()|[\]\\]/g;

/**
 * Escape toàn bộ ký tự đặc biệt của RegExp trước khi đưa vào truy vấn MongoDB `$regex`.
 * @param {unknown} input
 * @returns {string}
 */
const escapeRegex = (input = '') => {
  if (input === null || input === undefined) return '';
  return String(input).replace(REGEX_SPECIAL_CHARS, '\\$&');
};

/**
 * Tạo đối tượng RegExp an toàn từ chuỗi tìm kiếm người dùng nhập.
 * Trả về null nếu chuỗi rỗng sau khi trim.
 * @param {unknown} input
 * @param {string} [flags='i']
 * @returns {RegExp|null}
 */
const buildSafeRegex = (input = '', flags = 'i') => {
  const trimmed = input === null || input === undefined ? '' : String(input).trim();
  if (!trimmed) return null;
  return new RegExp(escapeRegex(trimmed), flags);
};

/**
 * Tạo bộ lọc MongoDB `{ $regex, $options }` an toàn từ từ khóa tìm kiếm.
 * Trả về null nếu chuỗi rỗng sau khi trim.
 * @param {unknown} input
 * @param {string} [options='i']
 * @returns {{ $regex: string, $options: string }|null}
 */
const buildMongoRegexFilter = (input = '', options = 'i') => {
  const trimmed = input === null || input === undefined ? '' : String(input).trim();
  if (!trimmed) return null;
  return { $regex: escapeRegex(trimmed), $options: options };
};

module.exports = {
  escapeRegex,
  buildSafeRegex,
  buildMongoRegexFilter,
};
