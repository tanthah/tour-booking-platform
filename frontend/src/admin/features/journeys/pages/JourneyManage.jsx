import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Flag,
  Plus,
  ArrowUpDown,
  History,
  Map as MapIcon,
  Calendar,
  MapPin,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { getJourneyDetail, startJourney, completeJourney } from '../api/journeys.api';
import { JOURNEY_STATUS_META, formatDateTimeVN } from '../constants/journeyConstants';
import StopStatusControl from '../components/StopStatusControl';
import AddStopModal from '../components/AddStopModal';
import SkipStopModal from '../components/SkipStopModal';
import AdjustTimeModal from '../components/AdjustTimeModal';
import ReorderStops from '../components/ReorderStops';
import JourneyLogs from './JourneyLogs';
import JourneyMap from '../components/AdminJourneyMap';
import { usePermission } from '../../../shared/hooks/usePermission';
import { ROUTE_PERMISSIONS } from '../../../shared/constants/routePermissions';
import {
  StatusBadge,
  LoadingState,
  ErrorState,
  GlobalAlert,
  ConfirmDialog,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function JourneyManage() {
  const { journeyId } = useParams();
  const { user, isAdmin: isAdminRole, hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const currentUser = user || {};
  const isAdmin =
    isAdminRole || (Array.isArray(currentUser.roles) && currentUser.roles.includes('ADMIN'));
  const listRoute = hasPerm(ROUTE_PERMISSIONS.journeysMonitor)
    ? '/admin/journeys'
    : '/admin/my-journeys';

  const [journey, setJourney] = useState(null);
  const [stops, setStops] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [activeTab, setActiveTab] = useState('operations'); // 'operations' | 'map' | 'logs'
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [showAddStop, setShowAddStop] = useState(false);
  const [skipTargetStop, setSkipTargetStop] = useState(null);
  const [adjustTargetStop, setAdjustTargetStop] = useState(null);
  const [reorderMode, setReorderMode] = useState(false);
  const [confirmMode, setConfirmMode] = useState(null); // 'START' | 'COMPLETE' | null

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      try {
        setError('');
        const res = await getJourneyDetail(journeyId);
        if (!active) return;
        setJourney(res?.data?.journey || null);
        setStops(res?.data?.stops || []);
        setStats(res?.data?.stats || null);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải chi tiết hành trình.').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [journeyId, reloadKey]);

  const handleReload = () => setReloadKey((k) => k + 1);

  const handleConfirmStartJourney = async () => {
    try {
      setActionBusy(true);
      setActionError('');
      await startJourney(journeyId, { version: journey?.version });
      showSuccess('Đã bắt đầu hành trình!');
      setConfirmMode(null);
      handleReload();
    } catch (err) {
      const msg = parseAdminError(err, 'Không thể bắt đầu hành trình.').message;
      setActionError(msg);
      showError(msg);
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCompleteJourney = async () => {
    try {
      setActionBusy(true);
      setActionError('');
      await completeJourney(journeyId, { version: journey?.version });
      showSuccess('Đã kết thúc hành trình!');
      setConfirmMode(null);
      handleReload();
    } catch (err) {
      const msg = parseAdminError(err, 'Không thể kết thúc hành trình.').message;
      setActionError(msg);
      showError(msg);
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !journey) {
    return <LoadingState message="Đang tải chi tiết hành trình..." />;
  }

  if (error || !journey) {
    return (
      <div>
        <div style={{ marginBottom: '14px' }}>
          <Link to={listRoute} className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} /> Quay lại danh sách
          </Link>
        </div>
        <ErrorState
          title="Không thể tải chi tiết hành trình"
          message={error || 'Hành trình không tồn tại.'}
          onRetry={handleReload}
        />
      </div>
    );
  }

  const tour = journey.tour_id || {};
  const dep = journey.departure_id || {};
  const hasActiveOtherStop = stops.some((s) => ['TRAVELLING', 'VISITING'].includes(s.status));
  const canEditSchedule = !['COMPLETED', 'CANCELLED'].includes(journey.status);

  return (
    <div>
      {/* Top navigation */}
      <div className="admin-panel-header" style={{ marginBottom: '12px' }}>
        <Link to={listRoute} className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} /> Danh sách hành trình
        </Link>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleReload}>
          <RefreshCw size={14} className={loading ? 'spinning' : ''} /> Làm mới
        </button>
      </div>

      {/* Header card */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <div className="admin-panel-header" style={{ alignItems: 'flex-start', marginBottom: 0 }}>
          <div>
            <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginBottom: '6px' }}>
              <span className="admin-code-pill admin-code-pill--neutral">{tour.code}</span>
              <StatusBadge status={journey.status} statusMap={JOURNEY_STATUS_META} />
            </div>
            <h4 className="admin-panel-title" style={{ marginBottom: '8px' }}>
              {tour.title}
            </h4>
            <div className="admin-row-gap-md admin-cell-sub" style={{ flexWrap: 'wrap' }}>
              <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                <Calendar size={14} /> Khởi hành: {formatDateTimeVN(dep.start_datetime)}
              </span>
              <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                <MapPin size={14} /> Tập trung: {dep.meeting_point}
              </span>
              <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                <UserCheck size={14} /> HDV: {journey.guide_id?.full_name || 'Chưa phân công'}
              </span>
            </div>
          </div>

          <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
            {journey.status === 'NOT_STARTED' && (
              <button
                type="button"
                className="btn btn-success"
                disabled={actionBusy || !journey.is_departure_day_reached}
                onClick={() => setConfirmMode('START')}
                title={
                  !journey.is_departure_day_reached
                    ? 'Chỉ có thể bắt đầu vào đúng ngày khởi hành'
                    : 'Bắt đầu hành trình'
                }
              >
                <Play size={16} /> Bắt đầu hành trình
              </button>
            )}

            {journey.status === 'IN_PROGRESS' && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={actionBusy}
                onClick={() => setConfirmMode('COMPLETE')}
              >
                <Flag size={16} /> Kết thúc hành trình
              </button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid var(--admin-border-subtle)',
          }}
        >
          <div className="admin-kv-row admin-cell-sub" style={{ marginBottom: '6px' }}>
            <span>
              Tiến độ thực tế:{' '}
              <strong>
                {stats?.completed_stops || 0}/{stats?.active_stops || 0} điểm
              </strong>
              {stats?.skipped_stops ? ` (${stats.skipped_stops} điểm bỏ qua)` : ''}
            </span>
            <strong>{journey.progress || 0}%</strong>
          </div>
          <div className="progress" style={{ height: '10px' }}>
            <div
              className={`progress-bar ${
                journey.status === 'COMPLETED' ? 'bg-success' : 'bg-warning'
              }`}
              style={{ width: `${journey.progress || 0}%` }}
            />
          </div>
        </div>
      </div>

      {!journey.is_departure_day_reached && journey.status === 'NOT_STARTED' && (
        <GlobalAlert
          variant="info"
          message='Chưa đến ngày khởi hành. Nút "Bắt đầu hành trình" sẽ tự động khả dụng vào ngày khởi hành.'
        />
      )}

      {actionError && (
        <GlobalAlert
          variant="error"
          message={actionError}
          onDismiss={() => setActionError('')}
        />
      )}

      {/* Tabs & schedule tools */}
      <div className="admin-panel-header">
        <div className="admin-tabs" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'operations' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('operations')}
          >
            Điều hành điểm dừng ({stops.length})
          </button>
          <button
            type="button"
            className={`admin-tab-btn admin-row-gap-sm ${activeTab === 'map' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('map')}
          >
            <MapIcon size={14} /> Bản đồ
          </button>
          {isAdmin && (
            <button
              type="button"
              className={`admin-tab-btn admin-row-gap-sm ${activeTab === 'logs' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('logs')}
            >
              <History size={14} /> Lịch sử cập nhật
            </button>
          )}
        </div>

        {activeTab === 'operations' && canEditSchedule && (
          <div className="admin-row-gap-sm">
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => setShowAddStop(true)}
            >
              <Plus size={14} /> Thêm điểm phát sinh
            </button>
            <button
              type="button"
              className={`btn btn-sm ${reorderMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setReorderMode(!reorderMode)}
            >
              <ArrowUpDown size={14} /> {reorderMode ? 'Đóng sắp xếp' : 'Đổi thứ tự'}
            </button>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'operations' && (
        <div className="row g-3">
          <div className="col-lg-7">
            {reorderMode ? (
              <ReorderStops
                journeyId={journeyId}
                journeyVersion={journey.version}
                stops={stops}
                onCancel={() => setReorderMode(false)}
                onSuccess={() => {
                  setReorderMode(false);
                  handleReload();
                }}
              />
            ) : (
              stops.map((stop, idx) => (
                <StopStatusControl
                  key={stop._id}
                  journeyId={journeyId}
                  journeyStatus={journey.status}
                  stop={stop}
                  index={idx}
                  hasActiveOtherStop={
                    hasActiveOtherStop && !['TRAVELLING', 'VISITING'].includes(stop.status)
                  }
                  onUpdated={handleReload}
                  onOpenSkip={(s) => setSkipTargetStop(s)}
                  onOpenAdjustTime={(s) => setAdjustTargetStop(s)}
                  onError={(msg) => setActionError(msg)}
                />
              ))
            )}
          </div>

          <div className="col-lg-5 d-none d-lg-block">
            <JourneyMap
              stops={stops}
              selectedStopId={selectedStopId}
              onSelectStop={(s) => setSelectedStopId(s._id)}
              height="480px"
            />
          </div>
        </div>
      )}

      {activeTab === 'map' && (
        <JourneyMap
          stops={stops}
          selectedStopId={selectedStopId}
          onSelectStop={(s) => setSelectedStopId(s._id)}
          height="520px"
        />
      )}

      {activeTab === 'logs' && isAdmin && <JourneyLogs journeyId={journeyId} />}

      {/* Modals */}
      <AddStopModal
        show={showAddStop}
        journeyId={journeyId}
        stops={stops}
        onClose={() => setShowAddStop(false)}
        onSuccess={handleReload}
      />

      <SkipStopModal
        show={Boolean(skipTargetStop)}
        journeyId={journeyId}
        stop={skipTargetStop}
        onClose={() => setSkipTargetStop(null)}
        onSuccess={handleReload}
      />

      <AdjustTimeModal
        show={Boolean(adjustTargetStop)}
        journeyId={journeyId}
        stop={adjustTargetStop}
        onClose={() => setAdjustTargetStop(null)}
        onSuccess={handleReload}
      />

      <ConfirmDialog
        show={confirmMode === 'START'}
        title="Bắt đầu hành trình"
        message='Xác nhận BẮT ĐẦU hành trình? Điểm đầu tiên sẽ chuyển sang "Đang di chuyển".'
        confirmText="Bắt đầu ngay"
        variant="primary"
        loading={actionBusy}
        onConfirm={handleConfirmStartJourney}
        onCancel={() => !actionBusy && setConfirmMode(null)}
      />

      <ConfirmDialog
        show={confirmMode === 'COMPLETE'}
        title="Kết thúc hành trình"
        message="Xác nhận KẾT THÚC toàn bộ hành trình? Thao tác này sẽ đóng tiến độ và thông báo hoàn thành cho tất cả khách hàng."
        confirmText="Kết thúc hành trình"
        variant="primary"
        loading={actionBusy}
        onConfirm={handleConfirmCompleteJourney}
        onCancel={() => !actionBusy && setConfirmMode(null)}
      />
    </div>
  );
}

export default JourneyManage;
