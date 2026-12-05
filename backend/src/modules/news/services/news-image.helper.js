const { extractPublicIdFromUrl } = require('../../../infrastructure/storage/cloudinary.service');

/**
 * Chuẩn hóa đối tượng cover_image, tự động suy ra public_id nếu thiếu.
 */
function normalizeCoverImage(nextCover, previousCover = null) {
  const safe = nextCover || {};
  const nextUrl = safe.url || '';
  const urlChanged = nextUrl !== (previousCover?.url || '');
  let nextPublicId = safe.public_id || '';

  if (urlChanged && (!nextPublicId || nextPublicId === previousCover?.public_id)) {
    nextPublicId = extractPublicIdFromUrl(nextUrl) || '';
  } else if (!nextPublicId && nextUrl) {
    nextPublicId = extractPublicIdFromUrl(nextUrl) || '';
  }

  return {
    url: nextUrl,
    public_id: nextPublicId,
    alt: safe.alt || '',
    caption: safe.caption || '',
  };
}

/**
 * Chuẩn hóa public_id cho các block ảnh trong mảng nội dung bài viết.
 */
function normalizeContentImages(content) {
  if (!Array.isArray(content)) return content;
  return content.map((block) => {
    if (block?.type === 'image' && block?.data?.file?.url && !block.data.file.public_id) {
      return {
        ...block,
        data: {
          ...block.data,
          file: {
            ...block.data.file,
            public_id: extractPublicIdFromUrl(block.data.file.url) || '',
          },
        },
      };
    }
    return block;
  });
}

function collectVersionImageEntries(versionObj) {
  const entries = [];
  if (!versionObj) return entries;
  if (versionObj.cover_image?.url || versionObj.cover_image?.public_id) {
    entries.push({
      url: versionObj.cover_image.url || '',
      public_id: versionObj.cover_image.public_id || '',
    });
  }
  if (Array.isArray(versionObj.content)) {
    versionObj.content.forEach((block) => {
      if (block?.type === 'image' && block?.data?.file) {
        const { url = '', public_id = '' } = block.data.file;
        if (url || public_id) {
          entries.push({ url, public_id });
        }
      }
    });
  }
  return entries;
}

/**
 * Thu thập toàn bộ ảnh đang được sử dụng bởi cả bản công khai lẫn draft_version
 * để tránh xóa nhầm ảnh đang dùng khi chỉnh sửa bản nháp.
 */
function collectArticleImageEntries(article) {
  return [
    ...collectVersionImageEntries(article),
    ...(article.draft_version ? collectVersionImageEntries(article.draft_version) : []),
  ];
}

/**
 * Kiểm tra bắt buộc nguồn tham khảo đối với bài viết tổng hợp (curated).
 */
function assertCuratedSources(contentSourceType, sources = []) {
  if (contentSourceType !== 'curated') return;
  const validSources = (Array.isArray(sources) ? sources : []).filter(
    (s) => s && ((s.title && String(s.title).trim()) || (s.url && String(s.url).trim()))
  );
  if (validSources.length === 0) {
    const error = new Error(
      'Bài viết tổng hợp (curated) bắt buộc phải có ít nhất 1 nguồn tham khảo'
    );
    error.statusCode = 400;
    throw error;
  }
}

module.exports = {
  normalizeCoverImage,
  normalizeContentImages,
  collectVersionImageEntries,
  collectArticleImageEntries,
  assertCuratedSources,
};
