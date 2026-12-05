/**
 * Helper dùng chung cho Module Reviews
 * - Chuẩn hóa/rút gọn tên người đánh giá (DEC-08)
 * - Escape ký tự đặc biệt cho RegExp (AC-22)
 * - Chuẩn hóa dữ liệu user/tour trả ra API public (không lộ thông tin nhạy cảm)
 */

const MAX_SEARCH_LENGTH = 100;

/**
 * Escape ký tự đặc biệt trong RegExp để tránh ReDoS hoặc lỗi truy vấn
 */
const escapeRegex = (input = '') => {
  const safe = String(input).trim().slice(0, MAX_SEARCH_LENGTH);
  return safe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Rút gọn tên khách hàng để bảo vệ dữ liệu cá nhân (VD: "Nguyễn Văn An" -> "Nguyễn V. An")
 */
const shortenDisplayName = (fullName) => {
  const clean = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!clean) return 'Khách hàng TourGo';

  const parts = clean.split(' ');
  if (parts.length === 1) {
    return parts[0];
  }
  if (parts.length === 2) {
    return `${parts[0]} ${parts[1].charAt(0).toUpperCase()}.`;
  }

  const first = parts[0];
  const last = parts[parts.length - 1];
  const middleInitials = parts
    .slice(1, -1)
    .map((p) => `${p.charAt(0).toUpperCase()}.`)
    .join(' ');

  return `${first} ${middleInitials} ${last}`;
};

/**
 * Chuẩn hóa đối tượng user trả về ở API public (tuyệt đối không trả email/phone)
 */
const formatPublicUser = (userDoc) => ({
  full_name: shortenDisplayName(userDoc?.full_name),
  avatar_url: userDoc?.avatar_url || null,
});

/**
 * Chuẩn hóa đối tượng tour trả về ở API public (xử lý tour ẩn/ngừng kinh doanh/xóa mềm theo DEC-10)
 */
const formatPublicTour = (tourDoc) => {
  if (!tourDoc) {
    return null;
  }

  const isAvailable = tourDoc.status === 'ACTIVE' && !tourDoc.deleted_at;
  return {
    _id: tourDoc._id,
    title: tourDoc.title || 'Tour không còn khả dụng',
    code: tourDoc.code || '',
    destination_location: tourDoc.destination_location || '',
    thumbnail: tourDoc.main_image || null,
    isAvailable,
  };
};

/**
 * Chuẩn hóa 1 review cho response API public
 */
const formatPublicReview = (rev) => ({
  _id: rev._id,
  rating: rev.rating,
  comment: rev.comment || '',
  images: Array.isArray(rev.images) ? rev.images : [],
  created_at: rev.created_at,
  user: formatPublicUser(rev.user_id),
  tour: formatPublicTour(rev.tour_id),
  reply: rev.reply?.content
    ? {
        content: rev.reply.content,
        replied_at: rev.reply.replied_at || null,
      }
    : null,
});

/**
 * Chuẩn hóa phân bố sao từ kết quả aggregation
 */
const buildRatingStats = (aggregateResult = []) => {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalReviews = 0;
  let totalScore = 0;

  aggregateResult.forEach((item) => {
    if (item._id >= 1 && item._id <= 5) {
      distribution[item._id] = item.count;
      totalReviews += item.count;
      totalScore += item._id * item.count;
    }
  });

  const averageRating = totalReviews > 0 ? Number((totalScore / totalReviews).toFixed(1)) : 0;

  return {
    averageRating,
    totalReviews,
    distribution,
  };
};

module.exports = {
  MAX_SEARCH_LENGTH,
  escapeRegex,
  shortenDisplayName,
  formatPublicUser,
  formatPublicTour,
  formatPublicReview,
  buildRatingStats,
};
