const {
  escapeHtml,
  sanitizeHref,
} = require('../../../infrastructure/mailer/templates/email-layout.template');

const ALLOWED_TAGS_BY_SOURCE = {
  manual: ['fullName'],
  departure_filter: ['fullName', 'orderCode', 'tourName', 'departureDate', 'meetingPoint'],
  newsletter_subscribers: ['fullName'],
};

const ALL_KNOWN_TAGS = ['fullName', 'orderCode', 'tourName', 'departureDate', 'meetingPoint'];

const MERGE_TAG_REGEX = /\{\{\s*([a-zA-Z0-9_]+)(?:\|([^}]*))?\s*\}\}/g;
const RAW_BRACE_TAG_REGEX = /\{\{([^}]*)\}\}/g;

/**
 * Kiểm tra tất cả merge tag `{{tag}}` hoặc `{{tag|mặc định}}` trong văn bản.
 * Chặn gửi nếu có biến không hợp lệ hoặc không thuộc nguồn người nhận hiện tại.
 */
function validateMergeTags(text = '', sourceType = 'manual') {
  const allowed = new Set(ALLOWED_TAGS_BY_SOURCE[sourceType] || ALLOWED_TAGS_BY_SOURCE.manual);
  const str = String(text || '');
  const usedTags = new Set();
  const unknownTags = new Set();

  let match;
  RAW_BRACE_TAG_REGEX.lastIndex = 0;
  while ((match = RAW_BRACE_TAG_REGEX.exec(str)) !== null) {
    const inside = String(match[1] || '').trim();
    const pipeIdx = inside.indexOf('|');
    const tagName = (pipeIdx >= 0 ? inside.slice(0, pipeIdx) : inside).trim();

    if (!tagName || !/^[a-zA-Z0-9_]+$/.test(tagName)) {
      unknownTags.add(`{{${inside}}}`);
    } else if (!allowed.has(tagName)) {
      unknownTags.add(tagName);
    } else {
      usedTags.add(tagName);
    }
  }

  return {
    valid: unknownTags.size === 0,
    allowedTags: Array.from(allowed),
    usedTags: Array.from(usedTags),
    unknownTags: Array.from(unknownTags),
  };
}

/**
 * Nội suy merge tag cho văn bản thuần (tiêu đề email, plain text).
 */
function interpolatePlainText(text = '', variables = {}) {
  return String(text || '').replace(MERGE_TAG_REGEX, (_, tagName, fallback) => {
    const val = variables?.[tagName];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
    return fallback !== undefined ? String(fallback).trim() : '';
  });
}

/**
 * Chuyển đổi inline Markdown an toàn: `**đậm**` và `[nhãn](url)`.
 * Mọi văn bản gốc đều được `escapeHtml`; URL phải đi qua `sanitizeHref`.
 */
function renderInlineMarkdown(line, tokenMap) {
  const restoreTokens = (escapedStr) =>
    escapedStr.replace(/__TG_TOKEN_(\d+)__/g, (_, idx) => tokenMap[Number(idx)] ?? '');

  // Tách link `[label](url)` trước để tránh xung đột với `**bold**`
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = linkRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'link', label: match[1], rawUrl: match[2] });
    lastIndex = linkRegex.lastIndex;
  }
  if (lastIndex < line.length) {
    parts.push({ type: 'text', value: line.slice(lastIndex) });
  }

  const formatBold = (raw) => {
    const escaped = escapeHtml(raw);
    const withBold = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong style="color:#0f172a;">$1</strong>');
    return restoreTokens(withBold);
  };

  return parts
    .map((part) => {
      if (part.type === 'text') {
        return formatBold(part.value);
      }
      // Khôi phục merge tag trong URL nếu cần, rồi kiểm tra sanitizeHref
      const safeUrl = sanitizeHref(part.rawUrl);
      const labelHtml = formatBold(part.label);
      if (!safeUrl) {
        return labelHtml;
      }
      return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#ea580c;text-decoration:underline;font-weight:600;">${labelHtml}</a>`;
    })
    .join('');
}

/**
 * Chuyển đổi Markdown tối giản thành HTML & plain text an toàn (không dùng thư viện ngoài).
 * Hỗ trợ: đoạn văn, xuống dòng, `**in đậm**`, danh sách `- ` / `* `, danh sách đánh số `1. `, `[link](url)`.
 * Merge tag được thay bằng placeholder trước khi parse để dữ liệu khách hàng không thể chèn HTML/Markdown.
 */
function renderSafeEmailMarkdown(markdownSource = '', variables = {}) {
  const source = String(markdownSource || '').replace(/\r\n/g, '\n');

  // Thay thế merge tag bằng token an toàn trước khi parse Markdown
  const htmlTokenMap = [];
  const tokenized = source.replace(MERGE_TAG_REGEX, (_, tagName, fallback) => {
    const val = variables?.[tagName];
    const resolved =
      val !== undefined && val !== null && String(val).trim() !== ''
        ? String(val).trim()
        : fallback !== undefined
          ? String(fallback).trim()
          : '';
    const idx = htmlTokenMap.length;
    htmlTokenMap.push(escapeHtml(resolved));
    return `__TG_TOKEN_${idx}__`;
  });

  const blocks = tokenized
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const htmlParts = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd());
    const isUnorderedList = lines.every((l) => /^[-*]\s+/.test(l.trim()));
    const isOrderedList = lines.every((l) => /^\d+\.\s+/.test(l.trim()));

    if (isUnorderedList) {
      const items = lines
        .map((l) => l.trim().replace(/^[-*]\s+/, ''))
        .map(
          (content) =>
            `<li style="margin:0 0 6px;color:#334155;font-size:15px;line-height:1.65;">${renderInlineMarkdown(content, htmlTokenMap)}</li>`
        )
        .join('');
      htmlParts.push(`<ul style="margin:0 0 16px;padding-left:20px;">${items}</ul>`);
      continue;
    }

    if (isOrderedList) {
      const items = lines
        .map((l) => l.trim().replace(/^\d+\.\s+/, ''))
        .map(
          (content) =>
            `<li style="margin:0 0 6px;color:#334155;font-size:15px;line-height:1.65;">${renderInlineMarkdown(content, htmlTokenMap)}</li>`
        )
        .join('');
      htmlParts.push(`<ol style="margin:0 0 16px;padding-left:20px;">${items}</ol>`);
      continue;
    }

    const paragraphHtml = lines
      .map((l) => renderInlineMarkdown(l, htmlTokenMap))
      .join('<br />');
    htmlParts.push(
      `<p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.7;">${paragraphHtml}</p>`
    );
  }

  // Plain text: nội suy biến + bỏ dấu ** + rút gọn link [label](url)
  const plainText = interpolatePlainText(source, variables)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safe = sanitizeHref(url);
      return safe ? `${label} (${safe})` : label;
    })
    .trim();

  return {
    html: htmlParts.join('\n'),
    text: plainText,
  };
}

module.exports = {
  ALLOWED_TAGS_BY_SOURCE,
  ALL_KNOWN_TAGS,
  validateMergeTags,
  interpolatePlainText,
  renderSafeEmailMarkdown,
};
