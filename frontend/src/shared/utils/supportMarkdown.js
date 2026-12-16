/**
 * Bộ phân tích cú pháp Markdown an toàn cho các trang thông tin tĩnh & hướng dẫn TourGo.
 * - Thuần JS, không dùng dangerouslySetInnerHTML → chống XSS 100%.
 * - Dùng chung cho cả phân hệ Khách hàng (hiển thị) và Quản trị (xem trước trực tiếp).
 * - Tương thích ngược với định dạng văn bản thuần cũ (I), II), •, sections[]).
 */

const H2_MD_RE = /^##\s+(.+)$/;
const H3_MD_RE = /^###\s+(.+)$/;
const ROMAN_HEADING_RE = /^[IVXLCDM]+(\)|\.\s)\s*.+$/;
const BLOCKQUOTE_RE = /^>\s?(.*)$/;
const UNORDERED_ITEM_RE = /^(\s*)(?:•|-|\*|\+)\s+(.+)$/;
const ORDERED_ITEM_RE = /^(\s*)(\d+)\.\s+(.+)$/;
const TABLE_SEP_RE = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/;

/**
 * Tách nội dung văn bản thống nhất từ object `page` (ưu tiên `content`, fallback `sections[]`).
 * @param {{ content?: string, sections?: Array<{ heading?: string, body?: string }> } | null} page
 * @returns {string}
 */
export function extractSupportDocumentSource(page) {
  if (!page) return '';
  if (typeof page.content === 'string' && page.content.trim()) {
    return page.content;
  }
  if (Array.isArray(page.sections) && page.sections.length > 0) {
    return page.sections
      .filter((s) => s && (s.heading || s.body))
      .map((s) => {
        const heading = String(s.heading || '').trim();
        const body = String(s.body || '').trim();
        return heading ? `## ${heading}\n${body}` : body;
      })
      .join('\n\n');
  }
  return '';
}

/**
 * Tách 1 dòng bảng Markdown thành mảng các ô.
 * @param {string} line
 * @returns {string[]}
 */
function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Kiểm tra dòng có khả năng là dòng bảng Markdown hay không.
 * @param {string} line
 * @returns {boolean}
 */
function isTableRowCandidate(line) {
  const trimmed = line.trim();
  return trimmed.includes('|') && trimmed.replace(/\|/g, '').trim().length > 0;
}

/**
 * Phân tích inline Markdown: `**in đậm**` và `` `mã` `` thành danh sách token an toàn.
 * @param {string} text
 * @returns {Array<{ type: 'text' | 'strong' | 'code', value: string }>}
 */
export function parseInlineTokens(text = '') {
  const source = String(text ?? '');
  if (!source) return [];

  const tokens = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: source.slice(lastIndex, match.index) });
    }
    const matched = match[0];
    if (matched.startsWith('**') && matched.endsWith('**')) {
      tokens.push({ type: 'strong', value: matched.slice(2, -2) });
    } else if (matched.startsWith('`') && matched.endsWith('`')) {
      tokens.push({ type: 'code', value: matched.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', value: matched });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < source.length) {
    tokens.push({ type: 'text', value: source.slice(lastIndex) });
  }

  return tokens;
}

/**
 * Phân tích văn bản Markdown / văn bản thuần thành mảng các block ngữ nghĩa:
 * - { type: 'h2', text }
 * - { type: 'h3', text }
 * - { type: 'p', text }
 * - { type: 'blockquote', text }
 * - { type: 'ul', items: Array<{ text: string, subItems: string[] }> }
 * - { type: 'ol', items: Array<{ text: string, subItems: string[] }> }
 * - { type: 'table', headers: string[], rows: string[][] }
 *
 * @param {string} rawSource
 * @returns {Array<object>}
 */
export function parseSupportMarkdown(rawSource = '') {
  const normalized = String(rawSource || '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 1. Tiêu đề H2 / H3 Markdown
    const h2Match = trimmed.match(H2_MD_RE);
    if (h2Match) {
      blocks.push({ type: 'h2', text: h2Match[1].trim() });
      i += 1;
      continue;
    }

    const h3Match = trimmed.match(H3_MD_RE);
    if (h3Match) {
      blocks.push({ type: 'h3', text: h3Match[1].trim() });
      i += 1;
      continue;
    }

    // 2. Tương thích ngược đề mục số La Mã (I), II)...)
    if (ROMAN_HEADING_RE.test(trimmed)) {
      blocks.push({ type: 'h2', text: trimmed });
      i += 1;
      continue;
    }

    // 3. Khối lưu ý (Blockquote > ...)
    if (BLOCKQUOTE_RE.test(trimmed)) {
      const quoteLines = [];
      while (i < lines.length && BLOCKQUOTE_RE.test(lines[i].trim())) {
        const m = lines[i].trim().match(BLOCKQUOTE_RE);
        if (m) quoteLines.push(m[1].trim());
        i += 1;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.filter(Boolean).join(' ') });
      continue;
    }

    // 4. Bảng Markdown
    if (
      isTableRowCandidate(rawLine) &&
      i + 1 < lines.length &&
      TABLE_SEP_RE.test(lines[i + 1])
    ) {
      const headers = splitTableRow(rawLine);
      i += 2; // Bỏ qua dòng header và dòng separator
      const rows = [];
      while (i < lines.length && isTableRowCandidate(lines[i])) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // 5. Danh sách không thứ tự (-, *, •)
    const ulFirst = rawLine.match(UNORDERED_ITEM_RE);
    if (ulFirst && ulFirst[1].length < 2) {
      const items = [];
      while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) break;
        const m = line.match(UNORDERED_ITEM_RE);
        if (!m) break;
        if (m[1].length >= 2 && items.length > 0) {
          items[items.length - 1].subItems.push(m[2].trim());
        } else {
          items.push({ text: m[2].trim(), subItems: [] });
        }
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 6. Danh sách có thứ tự (1., 2., ...) — hỗ trợ gạch đầu dòng con lùi 2+ khoảng trắng
    const olFirst = rawLine.match(ORDERED_ITEM_RE);
    if (olFirst && olFirst[1].length < 2) {
      const items = [];
      while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) {
          // Kiểm tra xem ngay sau dòng trống có tiếp tục mục số hay không
          const nextLine = lines[i + 1];
          if (nextLine && ORDERED_ITEM_RE.test(nextLine) && !nextLine.startsWith('  ')) {
            i += 1;
            continue;
          }
          break;
        }
        const mOl = line.match(ORDERED_ITEM_RE);
        if (mOl && mOl[1].length < 2) {
          items.push({ text: mOl[3].trim(), subItems: [] });
          i += 1;
          continue;
        }
        const mSubUl = line.match(UNORDERED_ITEM_RE);
        if (mSubUl && mSubUl[1].length >= 2 && items.length > 0) {
          items[items.length - 1].subItems.push(mSubUl[2].trim());
          i += 1;
          continue;
        }
        break;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 7. Đoạn văn thông thường (gộp các dòng liền kề không phải block khác)
    const paraLines = [];
    while (i < lines.length) {
      const line = lines[i];
      const t = line.trim();
      if (!t) break;
      if (
        H2_MD_RE.test(t) ||
        H3_MD_RE.test(t) ||
        ROMAN_HEADING_RE.test(t) ||
        BLOCKQUOTE_RE.test(t) ||
        (UNORDERED_ITEM_RE.test(line) && !line.startsWith('  ')) ||
        (ORDERED_ITEM_RE.test(line) && !line.startsWith('  ')) ||
        (isTableRowCandidate(line) && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(t);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'p', text: paraLines.join(' ') });
    }
  }

  return blocks;
}
