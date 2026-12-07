import { ProgressBar } from 'react-bootstrap';
import { JOURNEY_STATUS_META } from '../constants/journeyConstants';
import StatusBadge from '../../../shared/components/StatusBadge';

function JourneyProgress({ journey, stats }) {
  const statusMeta = JOURNEY_STATUS_META[journey?.status] || JOURNEY_STATUS_META.NOT_STARTED;
  const progress = Number(journey?.progress || 0);
  const completedCount = stats?.completed_stops ?? 0;
  const activeTotal = stats?.active_stops ?? 0;
  const skippedCount = stats?.skipped_stops ?? 0;

  return (
    <div className="cust-card p-3 p-md-4 mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <div className="text-muted" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
            Tiến độ hành trình
          </div>
          <div className="d-flex align-items-baseline gap-2 mt-1 tabular-nums">
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--cust-text)' }}>
              {progress}%
            </span>
            <span className="text-muted" style={{ fontSize: '0.875rem' }}>
              ({completedCount}/{activeTotal} địa điểm đã hoàn thành
              {skippedCount > 0 ? ` • ${skippedCount} điểm bỏ qua` : ''})
            </span>
          </div>
        </div>

        <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
      </div>

      <ProgressBar
        now={progress}
        variant={journey?.status === 'COMPLETED' ? 'success' : 'warning'}
        animated={journey?.status === 'IN_PROGRESS'}
        style={{ height: '12px', borderRadius: 'var(--cust-radius-full)', backgroundColor: 'var(--cust-surface-subtle)' }}
      />
    </div>
  );
}

export default JourneyProgress;

