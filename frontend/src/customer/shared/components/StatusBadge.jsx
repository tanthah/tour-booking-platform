/**
 * StatusBadge — Nhãn trạng thái Soft-Pill chuẩn v2.0 (6 tone: primary, success, warning, danger, info, neutral).
 */
function StatusBadge({
  tone = 'neutral',
  variant = 'pill',
  icon = null,
  className = '',
  children,
}) {
  const shapeClass = variant === 'tag' ? 'cust-badge--tag' : '';
  return (
    <span className={`cust-badge cust-badge--${tone} ${shapeClass} ${className}`.trim()}>
      {icon}
      <span>{children}</span>
    </span>
  );
}

export default StatusBadge;
