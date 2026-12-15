import { useState } from 'react';
import { BarChart3 } from 'lucide-react';

function formatVnd(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(amount) || 0))} đ`;
}

function formatCompactVnd(amount) {
  const num = Number(amount) || 0;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}K`;
  return String(Math.round(num));
}

export default function RevenueChart({ data, loading }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series = Array.isArray(data?.series) ? data.series : [];
  const totals = data?.totals || { gross_revenue: 0, refunded_amount: 0, net_revenue: 0, paid_order_count: 0 };
  const granularityLabel = data?.range?.granularity === 'month' ? 'theo tháng' : 'theo ngày';

  const maxValue = Math.max(1, ...series.map((item) => item.net_revenue || 0));
  const hasAnyRevenue = series.some((item) => (item.net_revenue || 0) > 0 || (item.gross_revenue || 0) > 0);
  const hoveredPoint = hoveredIdx !== null ? series[hoveredIdx] : null;

  // Cấu hình vùng vẽ SVG responsive
  const chartHeight = 250;
  const paddingTop = 20;
  const paddingBottom = 34;
  const paddingLeft = 56;
  const paddingRight = 16;
  const plotHeight = chartHeight - paddingTop - paddingBottom;
  const minWidth = Math.max(640, series.length * 28 + paddingLeft + paddingRight);
  const plotWidth = minWidth - paddingLeft - paddingRight;
  const slotWidth = series.length > 0 ? plotWidth / series.length : plotWidth;
  const barWidth = Math.max(8, Math.min(34, slotWidth * 0.62));
  const labelStep = series.length > 14 ? Math.ceil(series.length / 10) : 1;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="card border-0 shadow-sm rounded-4">
      <div className="card-body p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div className="d-flex align-items-center gap-2">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: 36,
                height: 36,
                backgroundColor: 'var(--admin-accent-soft)',
                color: 'var(--admin-accent)',
              }}
            >
              <BarChart3 size={18} />
            </div>
            <div>
              <h5 className="mb-0 fw-bold text-dark">Biểu đồ doanh thu ({granularityLabel})</h5>
              <small className="text-muted">
                Tổng doanh thu thuần: <strong className="text-dark">{formatVnd(totals.net_revenue)}</strong> ·{' '}
                {totals.paid_order_count} đơn đã thanh toán
              </small>
            </div>
          </div>

          {hoveredPoint && (
            <div className="px-3 py-2 rounded-3 bg-light border small">
              <span className="fw-bold text-dark me-2">{hoveredPoint.label}</span>
              <span className="text-success fw-semibold me-2">Thuần: {formatVnd(hoveredPoint.net_revenue)}</span>
              <span className="text-muted">({hoveredPoint.order_count} đơn)</span>
            </div>
          )}
        </div>

        {loading ? (
          <div className="text-center py-5 text-muted">Đang tải dữ liệu biểu đồ doanh thu...</div>
        ) : series.length === 0 ? (
          <div className="text-center py-5 text-muted">Không có dữ liệu trong khoảng thời gian đã chọn.</div>
        ) : !hasAnyRevenue ? (
          <div className="text-center py-5 text-muted">
            Chưa phát sinh doanh thu đã thanh toán trong khoảng thời gian này.
          </div>
        ) : (
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg
              viewBox={`0 0 ${minWidth} ${chartHeight}`}
              style={{ width: '100%', minWidth: `${Math.min(minWidth, 640)}px`, height: `${chartHeight}px` }}
              role="img"
              aria-label="Biểu đồ doanh thu TourGo"
            >
              {/* Đường lưới ngang và nhãn trục Y */}
              {yTicks.map((ratio) => {
                const value = maxValue * ratio;
                const y = paddingTop + plotHeight * (1 - ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={minWidth - paddingRight}
                      y2={y}
                      stroke="var(--admin-border)"
                      strokeDasharray={ratio === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={paddingLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="var(--admin-muted)"
                    >
                      {formatCompactVnd(value)}
                    </text>
                  </g>
                );
              })}

              {/* Cột doanh thu */}
              {series.map((item, idx) => {
                const barHeight = Math.max(
                  item.net_revenue > 0 ? 4 : 0,
                  (item.net_revenue / maxValue) * plotHeight
                );
                const x = paddingLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
                const y = paddingTop + plotHeight - barHeight;
                const isHovered = hoveredIdx === idx;
                const showLabel = idx % labelStep === 0 || idx === series.length - 1;

                return (
                  <g
                    key={item.key ?? item.label ?? idx}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={paddingLeft + idx * slotWidth}
                      y={paddingTop}
                      width={slotWidth}
                      height={plotHeight}
                      fill={isHovered ? 'rgba(234, 88, 12, 0.06)' : 'transparent'}
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={4}
                      fill={isHovered ? 'var(--admin-accent-hover)' : 'var(--admin-accent)'}
                    >
                      <title>{`${item.label}: ${formatVnd(item.net_revenue)} (${item.order_count} đơn)`}</title>
                    </rect>
                    {showLabel && (
                      <text
                        x={paddingLeft + idx * slotWidth + slotWidth / 2}
                        y={chartHeight - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fill={isHovered ? 'var(--admin-text)' : 'var(--admin-muted)'}
                        fontWeight={isHovered ? '700' : '400'}
                      >
                        {item.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
