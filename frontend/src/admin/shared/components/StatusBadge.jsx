/**
 * StatusBadge — Hiển thị nhãn trạng thái thống nhất.
 * Hỗ trợ `tone` chuẩn ('neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'accent' | 'purple')
 * và tương thích ngược hoàn toàn với `statusMap` cũ ({ label, bg, color, border, className, tone }).
 */
function StatusBadge({ status, statusMap, label, tone, className = '', style }) {
  const config = statusMap && status ? statusMap[status] : null;

  const displayLabel = label || config?.label || status || 'N/A';
  const customClass = config?.className || '';
  const resolvedTone = tone || config?.tone || (!config?.bg && !customClass ? 'neutral' : '');

  const dynamicStyle = {};
  if (config?.bg) dynamicStyle.backgroundColor = config.bg;
  if (config?.color) dynamicStyle.color = config.color;
  if (config?.border) dynamicStyle.border = `1px solid ${config.border}`;
  const mergedStyle =
    Object.keys(dynamicStyle).length > 0 || style ? { ...dynamicStyle, ...style } : undefined;

  return (
    <span
      className={`status-badge ${resolvedTone ? `status-badge--${resolvedTone}` : ''} ${customClass} ${className}`.trim()}
      style={mergedStyle}
    >
      {displayLabel}
    </span>
  );
}

export default StatusBadge;
