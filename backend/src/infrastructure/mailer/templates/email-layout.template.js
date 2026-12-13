const { FRONTEND_URL } = require('../../../config/app.config');
const { BRAND_NAME, DEFAULT_CONTACT } = require('../email-brand.helper');

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

const formatMoney = (amount) =>
  Number.isFinite(Number(amount)) ? `${Math.round(Number(amount)).toLocaleString('vi-VN')} đ` : '';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('vi-VN', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'Asia/Ho_Chi_Minh',
      });
};

const absoluteUrl = (path) => {
  if (!path) return '';
  const base = (process.env.FRONTEND_URL || FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
};

/**
 * Kiểm tra đường dẫn href an toàn cho CTA / liên kết email.
 * Chỉ chấp nhận https:, mailto:, tel: (cho phép http://localhost / 127.0.0.1 khi phát triển cục bộ).
 */
const sanitizeHref = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.href;
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
};

const COLOR_GRADIENTS = {
  '#ea580c': 'linear-gradient(135deg,#ea580c 0%,#fb923c 100%)',
  '#d97706': 'linear-gradient(135deg,#d97706 0%,#f59e0b 100%)',
  '#dc2626': 'linear-gradient(135deg,#dc2626 0%,#ef4444 100%)',
  '#0284c7': 'linear-gradient(135deg,#0284c7 0%,#38bdf8 100%)',
  '#2563eb': 'linear-gradient(135deg,#2563eb 0%,#7c3aed 100%)',
  '#475569': 'linear-gradient(135deg,#334155 0%,#64748b 100%)',
};

function renderBlock(block, themeColor) {
  if (!block || !block.type) return { html: '', text: '' };

  switch (block.type) {
    case 'paragraph': {
      const content = String(block.text || '').trim();
      if (!content) return { html: '', text: '' };
      return {
        html: `<p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.7;">${escapeHtml(content)}</p>`,
        text: content,
      };
    }

    case 'highlight': {
      const label = block.label ? String(block.label) : '';
      const code = String(block.code || '');
      const hint = block.hint ? String(block.hint) : '';
      return {
        html: `
          <div style="background:#f8fafc;border:2px dashed ${escapeHtml(themeColor)};border-radius:12px;padding:22px 16px;text-align:center;margin:20px 0;">
            ${label ? `<p style="color:#64748b;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin:0 0 8px;">${escapeHtml(label)}</p>` : ''}
            <div style="font-size:36px;font-weight:800;letter-spacing:8px;color:${escapeHtml(themeColor)};font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${escapeHtml(code)}</div>
            ${hint ? `<p style="color:#64748b;font-size:13px;margin:10px 0 0;">${escapeHtml(hint)}</p>` : ''}
          </div>
        `,
        text: `${label ? `${label}: ` : ''}${code}${hint ? ` (${hint})` : ''}`,
      };
    }

    case 'details': {
      const validRows = (block.rows || []).filter(
        ([, value]) => value !== undefined && value !== null && value !== ''
      );
      if (validRows.length === 0) return { html: '', text: '' };
      const rowsHtml = validRows
        .map(
          ([label, value]) => `
          <tr>
            <td style="padding:10px 12px;color:#64748b;border-bottom:1px solid #e2e8f0;width:38%;font-size:14px;">${escapeHtml(label)}</td>
            <td style="padding:10px 12px;color:#0f172a;border-bottom:1px solid #e2e8f0;font-weight:600;font-size:14px;">${escapeHtml(value)}</td>
          </tr>
        `
        )
        .join('');
      const rowsText = validRows.map(([label, value]) => `- ${label}: ${value}`).join('\n');
      return {
        html: `
          ${block.heading ? `<h3 style="margin:18px 0 10px;color:#0f172a;font-size:15px;">${escapeHtml(block.heading)}</h3>` : ''}
          <table role="presentation" style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin:0 0 18px;">
            ${rowsHtml}
          </table>
        `,
        text: `${block.heading ? `${block.heading}\n` : ''}${rowsText}`,
      };
    }

    case 'compare': {
      const oldLabel = block.oldLabel || 'Thông tin cũ';
      const newLabel = block.newLabel || 'Thông tin mới';
      const oldVal = block.oldValue || '(Chưa xác định)';
      const newVal = block.newValue || '';
      const reason = block.reason || '';
      return {
        html: `
          <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;padding:14px 18px;margin-bottom:12px;">
            <p style="margin:0 0 6px;color:#9f1239;font-size:12px;font-weight:700;text-transform:uppercase;">${escapeHtml(oldLabel)}</p>
            <p style="margin:0;color:#881337;font-size:15px;text-decoration:line-through;">${escapeHtml(oldVal)}</p>
          </div>
          <div style="background:#f0fdf4;border:2px solid #86efac;border-radius:10px;padding:16px 18px;margin-bottom:14px;">
            <p style="margin:0 0 6px;color:#166534;font-size:12px;font-weight:700;text-transform:uppercase;">${escapeHtml(newLabel)}</p>
            <p style="margin:0;color:#14532d;font-size:16px;font-weight:700;">${escapeHtml(newVal)}</p>
          </div>
          ${
            reason
              ? `<div style="background:#f8fafc;border-radius:8px;padding:12px 16px;margin-bottom:16px;border:1px solid #e2e8f0;">
                   <p style="margin:0 0 4px;color:#64748b;font-size:12px;font-weight:600;">${escapeHtml(block.reasonLabel || 'Lý do điều chỉnh')}:</p>
                   <p style="margin:0;color:#334155;font-style:italic;line-height:1.6;font-size:14px;">"${escapeHtml(reason)}"</p>
                 </div>`
              : ''
          }
        `,
        text: `${oldLabel}: ${oldVal}\n${newLabel}: ${newVal}${reason ? `\nLý do: ${reason}` : ''}`,
      };
    }

    case 'cardList': {
      const items = Array.isArray(block.items) ? block.items : [];
      if (items.length === 0) return { html: '', text: '' };
      const cardsHtml = items
        .map((item) => {
          const safeHref = sanitizeHref(item.url);
          return `
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:12px;">
              <h4 style="margin:0 0 6px;color:#0f172a;font-size:15px;">Thiệp dành cho: <strong>${escapeHtml(item.recipientName || 'bạn')}</strong></h4>
              ${item.tourName ? `<p style="margin:0 0 10px;font-size:13px;color:#64748b;">Tour: ${escapeHtml(item.tourName)}</p>` : ''}
              ${
                safeHref
                  ? `<a href="${escapeHtml(safeHref)}" style="display:inline-block;background:${escapeHtml(themeColor)};color:#ffffff;text-decoration:none;padding:9px 18px;border-radius:8px;font-weight:600;font-size:13px;">${escapeHtml(item.ctaLabel || 'Mở xem thiệp kỷ niệm')}</a>`
                  : ''
              }
            </div>
          `;
        })
        .join('');
      const cardsText = items
        .map((item) => `- Thiệp cho ${item.recipientName || 'bạn'}${item.url ? `: ${item.url}` : ''}`)
        .join('\n');
      return {
        html: `
          ${block.heading ? `<h3 style="color:#334155;font-size:15px;margin:0 0 12px;border-bottom:2px solid #e2e8f0;padding-bottom:8px;">${escapeHtml(block.heading)}</h3>` : ''}
          ${cardsHtml}
        `,
        text: `${block.heading ? `${block.heading}\n` : ''}${cardsText}`,
      };
    }

    case 'cta': {
      const rawUrl = block.url || (block.path ? absoluteUrl(block.path) : '');
      const safeHref = sanitizeHref(rawUrl);
      if (!block.label || !safeHref) return { html: '', text: '' };
      const bg = block.color || themeColor;
      return {
        html: `
          <p style="margin:24px 0 10px;text-align:center;">
            <a href="${escapeHtml(safeHref)}" style="display:inline-block;padding:12px 24px;border-radius:9px;background:${escapeHtml(bg)};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">${escapeHtml(block.label)}</a>
          </p>
        `,
        text: `${block.label}: ${safeHref}`,
      };
    }

    case 'richText': {
      const safeHtml = String(block.html || '');
      const plainText = String(block.text || '').trim();
      if (!safeHtml && !plainText) return { html: '', text: '' };
      return {
        html: `<div style="margin:0 0 18px;color:#334155;font-size:15px;line-height:1.7;">${safeHtml}</div>`,
        text: plainText,
      };
    }

    default:
      return { html: '', text: '' };
  }
}

/**
 * Bố cục email dạng khối thống nhất của TourGo.
 * Trả về `{ html, text }` kèm `preheader` ẩn và footer đọc từ `Setting` (fallback đồng nhất `contactLinks.js`).
 */
const renderEmailLayout = ({
  title,
  subtitle = '',
  preheader = '',
  greetingName,
  hideGreeting = false,
  blocks = [],
  note = '',
  themeColor = '#ea580c',
  themeGradient,
  footerContact = DEFAULT_CONTACT,
} = {}) => {
  const contact = {
    brandName: footerContact?.brandName || BRAND_NAME,
    phone: typeof footerContact?.phone === 'string' ? footerContact.phone.trim() : '',
    email: typeof footerContact?.email === 'string' ? footerContact.email.trim() : '',
    address: typeof footerContact?.address === 'string' ? footerContact.address.trim() : '',
    logoUrl: typeof footerContact?.logoUrl === 'string' ? footerContact.logoUrl.trim() : '',
  };

  const contactItemsHtml = [
    contact.phone ? `Hotline: ${escapeHtml(contact.phone)}` : '',
    contact.email ? `Email: ${escapeHtml(contact.email)}` : '',
  ].filter(Boolean);
  const contactLineHtml = contactItemsHtml.length > 0 ? `<div>${contactItemsHtml.join(' · ')}</div>` : '';
  const addressLineHtml = contact.address ? `<div>${escapeHtml(contact.address)}</div>` : '';

  const gradient = themeGradient || COLOR_GRADIENTS[themeColor] || `linear-gradient(135deg,${themeColor} 0%,${themeColor} 100%)`;
  const renderedBlocks = blocks.map((b) => renderBlock(b, themeColor)).filter((r) => r.html || r.text);

  const preheaderHtml = preheader
    ? `<div style="display:none;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}</div>`
    : '';

  const logoHtml = contact.logoUrl
    ? `<img src="${escapeHtml(contact.logoUrl)}" alt="${escapeHtml(contact.brandName)}" style="height:32px;max-width:140px;object-fit:contain;margin-bottom:10px;display:block;" />`
    : '';

  const greetingText = hideGreeting ? '' : `Xin chào ${greetingName || 'bạn'},`;
  const greetingHtml = hideGreeting
    ? ''
    : `<p style="margin:0 0 16px;color:#0f172a;font-size:16px;font-weight:600;">Xin chào ${escapeHtml(greetingName || 'bạn')},</p>`;

  const html = `
    <div style="margin:0;padding:28px 12px;background:#f1f5f9;font-family:'Inter',Arial,Helvetica,sans-serif;color:#334155;">
      ${preheaderHtml}
      <div style="max-width:600px;margin:0 auto;overflow:hidden;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
        <div style="padding:26px 28px;background:${gradient};color:#ffffff;">
          ${logoHtml}
          <div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;font-weight:700;opacity:.92;">${escapeHtml(contact.brandName)}</div>
          <h1 style="margin:8px 0 0;font-size:22px;line-height:1.35;color:#ffffff;">${escapeHtml(title || contact.brandName)}</h1>
          ${subtitle ? `<p style="margin:6px 0 0;font-size:14px;opacity:.9;color:#ffffff;">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div style="padding:28px;">
          ${greetingHtml}
          ${renderedBlocks.map((b) => b.html).join('\n')}
          ${note ? `<p style="margin:20px 0 0;padding-top:16px;border-top:1px dashed #cbd5e1;color:#64748b;font-size:13px;line-height:1.6;">${escapeHtml(note)}</p>` : ''}
        </div>
        <div style="padding:18px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;color:#64748b;text-align:center;font-size:12px;line-height:1.6;">
          <div style="font-weight:700;color:#334155;margin-bottom:4px;">${escapeHtml(contact.brandName)}</div>
          ${contactLineHtml}
          ${addressLineHtml}
          <div style="margin-top:6px;color:#94a3b8;">© 2026 ${escapeHtml(contact.brandName)} · Chúc bạn có những chuyến đi tuyệt vời.</div>
        </div>
      </div>
    </div>
  `.trim();

  const footerTextHeader = [
    contact.brandName,
    contact.phone ? `Hotline: ${contact.phone}` : '',
    contact.email ? `Email: ${contact.email}` : '',
  ]
    .filter(Boolean)
    .join(' | ');
  const footerTextLines = [footerTextHeader, contact.address].filter(Boolean).join('\n');

  const textParts = [
    `${contact.brandName} — ${title || ''}`.trim(),
    greetingText,
    ...renderedBlocks.map((b) => b.text).filter(Boolean),
    note,
    `---\n${footerTextLines}`,
  ].filter(Boolean);

  return {
    html,
    text: textParts.join('\n\n'),
  };
};

/**
 * Wrapper tương thích ngược trả về HTML string cho caller cũ.
 */
const renderNotificationEmailLayout = ({
  title,
  intro = {},
  details = [],
  ctaLabel,
  ctaPath,
  accent = '#ea580c',
  preheader = '',
  footerContact = DEFAULT_CONTACT,
} = {}) => {
  const blocks = [];
  if (intro.message) blocks.push({ type: 'paragraph', text: intro.message });
  if (details.length > 0) blocks.push({ type: 'details', rows: details });
  if (ctaLabel && ctaPath) blocks.push({ type: 'cta', label: ctaLabel, path: ctaPath });

  return renderEmailLayout({
    title,
    preheader: preheader || intro.message || title,
    greetingName: intro.name || 'bạn',
    blocks,
    note: intro.note || '',
    themeColor: accent,
    footerContact,
  }).html;
};

/**
 * Trả về cả `{ html, text }` cho notification events mới.
 */
const renderNotificationEmail = ({
  title,
  intro = {},
  details = [],
  blocks: extraBlocks = [],
  ctaLabel,
  ctaPath,
  ctaUrl,
  accent = '#ea580c',
  preheader = '',
  footerContact = DEFAULT_CONTACT,
} = {}) => {
  const blocks = [];
  if (intro.message) blocks.push({ type: 'paragraph', text: intro.message });
  if (details.length > 0) blocks.push({ type: 'details', rows: details });
  if (Array.isArray(extraBlocks) && extraBlocks.length > 0) blocks.push(...extraBlocks);
  if (ctaLabel && (ctaUrl || ctaPath)) {
    blocks.push({ type: 'cta', label: ctaLabel, url: ctaUrl, path: ctaPath });
  }

  return renderEmailLayout({
    title,
    preheader: preheader || intro.message || title,
    greetingName: intro.name || 'bạn',
    blocks,
    note: intro.note || '',
    themeColor: accent,
    footerContact,
  });
};

module.exports = {
  escapeHtml,
  formatMoney,
  formatDate,
  absoluteUrl,
  sanitizeHref,
  renderEmailLayout,
  renderNotificationEmailLayout,
  renderNotificationEmail,
};
