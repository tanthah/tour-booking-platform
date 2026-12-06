const { FRONTEND_URL } = require('../../../config/app.config');

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));

const formatMoney = (amount) =>
  Number.isFinite(Number(amount)) ? `${Number(amount).toLocaleString('vi-VN')}đ` : '';

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString('vi-VN', { dateStyle: 'long', timeStyle: 'short' });
};

const absoluteUrl = (path) => {
  if (!path) return '';
  const base = (process.env.FRONTEND_URL || FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
};

const renderNotificationEmailLayout = ({
  title,
  intro,
  details = [],
  ctaLabel,
  ctaPath,
  accent = '#ea580c',
}) => {
  const rows = details
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(
      ([label, value]) => `
      <tr>
        <td style="padding:9px 12px;color:#64748b;border-bottom:1px solid #e2e8f0;width:38%;">${escapeHtml(label)}</td>
        <td style="padding:9px 12px;color:#1e293b;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(value)}</td>
      </tr>
    `
    )
    .join('');

  const button =
    ctaLabel && ctaPath
      ? `
    <p style="margin:26px 0 8px;text-align:center;">
      <a href="${escapeHtml(absoluteUrl(ctaPath))}" style="display:inline-block;padding:12px 22px;border-radius:9px;background:${accent};color:#fff;text-decoration:none;font-weight:700;">${escapeHtml(ctaLabel)}</a>
    </p>
  `
      : '';

  return `
    <div style="margin:0;padding:28px 12px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#334155;">
      <div style="max-width:600px;margin:0 auto;overflow:hidden;border:1px solid #e2e8f0;border-radius:16px;background:#fff;">
        <div style="padding:25px 28px;background:linear-gradient(135deg,${accent},#fb923c);color:#fff;">
          <div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.9;">TourGo</div>
          <h1 style="margin:8px 0 0;font-size:23px;line-height:1.35;">${escapeHtml(title)}</h1>
        </div>
        <div style="padding:28px;">
          <p style="margin:0 0 16px;color:#1e293b;font-size:16px;">Xin chào ${escapeHtml(intro.name || 'Quý khách')},</p>
          <p style="margin:0 0 20px;color:#475569;line-height:1.7;">${escapeHtml(intro.message || '')}</p>
          ${rows ? `<table role="presentation" style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:10px;overflow:hidden;">${rows}</table>` : ''}
          ${button}
          ${intro.note ? `<p style="margin:22px 0 0;color:#64748b;font-size:13px;line-height:1.6;">${escapeHtml(intro.note)}</p>` : ''}
        </div>
        <div style="padding:16px 24px;background:#f8fafc;color:#94a3b8;text-align:center;font-size:12px;">© 2026 TourGo · Chúc bạn có những chuyến đi tuyệt vời.</div>
      </div>
    </div>
  `;
};

module.exports = {
  escapeHtml,
  formatMoney,
  formatDate,
  absoluteUrl,
  renderNotificationEmailLayout,
};
