import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, UserCheck, Eye, AlertTriangle, XCircle, RefreshCw, Compass, Navigation, Clock, CheckCircle2 } from 'lucide-react';
import {
  listAllJourneysAdmin,
  getAssignedJourneysStaff,
  getAvailableGuidesAdmin,
  cancelJourneyAdmin,
} from '../api/journeys.api';
import { JOURNEY_STATUS_META, formatDateTimeVN } from '../constants/journeyConstants';
import AssignGuideModal from '../components/AssignGuideModal';
import CreateJourneyModal from '../components/CreateJourneyModal';
import {
  AdminPageHeader,
  AdminSummaryCards,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
  ReasonDialog,
} from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

function JourneyList({ mode = 'auto' }) {
  const navigate = useNavigate();
  const { user, isAdmin: isAdminRole } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  // Giữ nguyên hoàn toàn logic xác định mode Admin / Staff
  const currentUser = user || {};
  const isAdminUser =
    isAdminRole ||
    (Array.isArray(currentUser.roles) && currentUser.roles.includes('ADMIN'));
  const isAdminMode = mode === 'admin' || (mode === 'auto' && isAdminUser);

  const [journeys, setJourneys] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    not_started: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
    needs_attention: 0,
  });
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Bộ lọc
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [guideFilter, setGuideFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(false);

  // Modals & Dialogs
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [assignModalJourney, setAssignModalJourney] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!isAdminMode) return;
    let active = true;
    async function loadGuides() {
      try {
        const res = await getAvailableGuidesAdmin();
        if (active && res?.data) setGuides(res.data);
      } catch {
        // ignore guide dropdown error
      }
    }
    loadGuides();
    return () => {
      active = false;
    };
  }, [isAdminMode]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const params = {};
        if (statusFilter && statusFilter !== 'ALL') params.status = statusFilter;
        if (search.trim()) params.search = search.trim();
        if (dateFilter) params.date = dateFilter;

        if (isAdminMode) {
          if (guideFilter) params.guide_id = guideFilter;
          if (attentionOnly) params.attention_only = true;
          const listRes = await listAllJourneysAdmin(params);
          if (!active) return;
          const list = listRes?.data?.items || [];
          setJourneys(list);
          if (listRes?.data?.summary) {
            setSummary(listRes.data.summary);
          } else {
            setSummary({
              total: list.length,
              not_started: list.filter((j) => j.status === 'NOT_STARTED').length,
              in_progress: list.filter((j) => j.status === 'IN_PROGRESS').length,
              completed: list.filter((j) => j.status === 'COMPLETED').length,
              cancelled: list.filter((j) => j.status === 'CANCELLED').length,
              needs_attention: list.filter(
                (j) => j.alerts?.needs_attention || j.alerts?.has_schedule_changes,
              ).length,
            });
          }
        } else {
          const res = await getAssignedJourneysStaff(params);
          if (!active) return;
          const list = res?.data?.items || [];
          setJourneys(list);
          if (res?.data?.summary) {
            setSummary({ needs_attention: 0, ...res.data.summary });
          } else {
            setSummary({
              total: list.length,
              not_started: list.filter((j) => j.status === 'NOT_STARTED').length,
              in_progress: list.filter((j) => j.status === 'IN_PROGRESS').length,
              completed: list.filter((j) => j.status === 'COMPLETED').length,
              cancelled: list.filter((j) => j.status === 'CANCELLED').length,
              needs_attention: 0,
            });
          }
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách hành trình.').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isAdminMode, statusFilter, search, guideFilter, dateFilter, attentionOnly, reloadKey]);

  const handleConfirmCancelJourney = async (reason) => {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      await cancelJourneyAdmin(cancelTarget._id, { reason: reason.trim() });
      showSuccess(`Đã hủy hành trình "${cancelTarget.tour_id?.title || ''}"`);
      setCancelTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Không thể hủy hành trình.').message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title={isAdminMode ? 'Giám sát Hành trình Tour' : 'Hành trình được phân công'}
        subtitle={
          isAdminMode
            ? 'Theo dõi tiến độ các đoàn khởi hành, phân công hướng dẫn viên và kiểm tra lịch sử điều chỉnh.'
            : 'Quản lý trạng thái tham quan và điều chỉnh lịch trình thực tế cho các đoàn bạn phụ trách.'
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={15} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            {isAdminMode && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowCreateModal(true)}
              >
                <Plus size={16} /> Khởi tạo hành trình
              </button>
            )}
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && journeys.length === 0}
        items={
          isAdminMode
            ? [
                {
                  key: 'total',
                  label: 'Tổng hành trình',
                  value: summary.total,
                  subtext:
                    summary.not_started > 0 ? `${summary.not_started} chưa bắt đầu` : 'Toàn hệ thống',
                  icon: Compass,
                  tone: 'primary',
                  active: statusFilter === 'ALL' && !attentionOnly,
                  onClick: () => {
                    setStatusFilter('ALL');
                    setAttentionOnly(false);
                  },
                },
                {
                  key: 'in_progress',
                  label: 'Đang diễn ra',
                  value: summary.in_progress,
                  icon: Navigation,
                  tone: 'accent',
                  active: statusFilter === 'IN_PROGRESS' && !attentionOnly,
                  onClick: () => {
                    setAttentionOnly(false);
                    setStatusFilter(statusFilter === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS');
                  },
                },
                {
                  key: 'attention',
                  label: 'Cần chú ý / Bất thường',
                  value: summary.needs_attention,
                  subtext: 'Chưa gán HDV, trễ giờ hoặc đổi lịch',
                  icon: AlertTriangle,
                  tone: 'danger',
                  active: attentionOnly,
                  onClick: () => {
                    setStatusFilter('ALL');
                    setAttentionOnly(!attentionOnly);
                  },
                },
                {
                  key: 'completed',
                  label: 'Hoàn thành',
                  value: summary.completed,
                  subtext: summary.cancelled > 0 ? `${summary.cancelled} đã hủy` : '',
                  icon: CheckCircle2,
                  tone: 'success',
                  active: statusFilter === 'COMPLETED' && !attentionOnly,
                  onClick: () => {
                    setAttentionOnly(false);
                    setStatusFilter(statusFilter === 'COMPLETED' ? 'ALL' : 'COMPLETED');
                  },
                },
              ]
            : [
                {
                  key: 'total',
                  label: 'Hành trình được giao',
                  value: summary.total,
                  icon: Compass,
                  tone: 'primary',
                  active: statusFilter === 'ALL',
                  onClick: () => setStatusFilter('ALL'),
                },
                {
                  key: 'not_started',
                  label: 'Chưa bắt đầu',
                  value: summary.not_started,
                  icon: Clock,
                  tone: 'warning',
                  active: statusFilter === 'NOT_STARTED',
                  onClick: () =>
                    setStatusFilter(statusFilter === 'NOT_STARTED' ? 'ALL' : 'NOT_STARTED'),
                },
                {
                  key: 'in_progress',
                  label: 'Đang diễn ra',
                  value: summary.in_progress,
                  icon: Navigation,
                  tone: 'accent',
                  active: statusFilter === 'IN_PROGRESS',
                  onClick: () =>
                    setStatusFilter(statusFilter === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS'),
                },
                {
                  key: 'completed',
                  label: 'Hoàn thành',
                  value: summary.completed,
                  icon: CheckCircle2,
                  tone: 'success',
                  active: statusFilter === 'COMPLETED',
                  onClick: () =>
                    setStatusFilter(statusFilter === 'COMPLETED' ? 'ALL' : 'COMPLETED'),
                },
              ]
        }
      />

      {/* Bộ lọc */}
      <div className="card" style={{ marginBottom: '18px' }}>
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label">Tìm kiếm</label>
            <input
              type="text"
              className="form-control"
              placeholder="Tên tour, mã tour, hướng dẫn viên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-2">
            <label className="form-label">Trạng thái</label>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Tất cả</option>
              <option value="NOT_STARTED">Chưa bắt đầu</option>
              <option value="IN_PROGRESS">Đang diễn ra</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>

          <div className="col-md-2">
            <label className="form-label">Ngày khởi hành</label>
            <input
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          {isAdminMode && (
            <div className="col-md-3">
              <label className="form-label">Hướng dẫn viên</label>
              <select
                className="form-control"
                value={guideFilter}
                onChange={(e) => setGuideFilter(e.target.value)}
              >
                <option value="">Tất cả nhân viên</option>
                {guides.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.full_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isAdminMode && (
            <div className="col-md-2" style={{ paddingBottom: '6px' }}>
              <label className="checkbox-label admin-text-danger" style={{ fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={attentionOnly}
                  onChange={(e) => setAttentionOnly(e.target.checked)}
                />
                <span>Cần chú ý / Bất thường</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Không thể tải danh sách hành trình"
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : loading ? (
        <LoadingState message="Đang tải danh sách hành trình..." />
      ) : journeys.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Không có hành trình nào phù hợp với bộ lọc."
        />
      ) : (
        <div className="card admin-card-flush">
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Tour &amp; Đợt khởi hành</th>
                  <th>Hướng dẫn viên</th>
                  <th>Trạng thái</th>
                  <th>Tiến độ</th>
                  {isAdminMode && <th>Cảnh báo</th>}
                  <th style={{ textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {journeys.map((j) => {
                  const alerts = j.alerts || {};
                  return (
                    <tr key={j._id}>
                      <td>
                        <div className="admin-cell-strong">
                          [{j.tour_id?.code}] {j.tour_id?.title}
                        </div>
                        <div className="admin-cell-sub">
                          Khởi hành: {formatDateTimeVN(j.departure_id?.start_datetime)} • Tập trung:{' '}
                          {j.departure_id?.meeting_point}
                        </div>
                        <div className="admin-cell-sub">
                          Khách: {j.departure_id?.booked_slots || 0}/
                          {j.departure_id?.total_slots || 0}
                        </div>
                      </td>

                      <td>
                        {j.guide_id ? (
                          <div>
                            <div className="admin-cell-strong">{j.guide_id.full_name}</div>
                            <div className="admin-cell-sub">{j.guide_id.phone}</div>
                          </div>
                        ) : (
                          <StatusBadge tone="warning" label="Chưa phân công" />
                        )}
                      </td>

                      <td>
                        <StatusBadge status={j.status} statusMap={JOURNEY_STATUS_META} />
                      </td>

                      <td style={{ minWidth: '130px' }}>
                        <div className="admin-kv-row admin-cell-sub" style={{ marginBottom: '4px' }}>
                          <span>
                            {j.stats?.completed_stops || 0}/{j.stats?.active_stops || 0} điểm
                          </span>
                          <strong>{j.progress || 0}%</strong>
                        </div>
                        <div className="progress" style={{ height: '6px' }}>
                          <div
                            className={`progress-bar ${
                              j.status === 'COMPLETED' ? 'bg-success' : 'bg-warning'
                            }`}
                            style={{ width: `${j.progress || 0}%` }}
                          />
                        </div>
                      </td>

                      {isAdminMode && (
                        <td>
                          <div className="admin-stack-sm" style={{ gap: '4px' }}>
                            {alerts.not_started_on_day && (
                              <StatusBadge
                                tone="danger"
                                label={
                                  <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                                    <AlertTriangle size={12} /> Đến ngày chưa bắt đầu
                                  </span>
                                }
                              />
                            )}
                            {alerts.long_running && (
                              <StatusBadge tone="warning" label="Đang diễn ra kéo dài" />
                            )}
                            {alerts.has_schedule_changes && (
                              <StatusBadge
                                tone="info"
                                label={`${j.schedule_changes_count} lần đổi lịch trình`}
                              />
                            )}
                            {!alerts.not_started_on_day &&
                              !alerts.long_running &&
                              !alerts.has_schedule_changes && (
                                <span className="admin-cell-sub">Bình thường</span>
                              )}
                          </div>
                        </td>
                      )}

                      <td style={{ textAlign: 'right' }}>
                        <div
                          className="admin-row-gap-sm"
                          style={{ justifyContent: 'flex-end', gap: '6px' }}
                        >
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            onClick={() => navigate(`/admin/journeys/${j._id}`)}
                          >
                            <Eye size={14} /> {isAdminMode ? 'Giám sát' : 'Điều hành'}
                          </button>

                          {isAdminMode && !['COMPLETED', 'CANCELLED'].includes(j.status) && (
                            <>
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                title="Phân công hướng dẫn viên"
                                aria-label="Phân công hướng dẫn viên"
                                onClick={() => setAssignModalJourney(j)}
                              >
                                <UserCheck size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                title="Hủy hành trình"
                                aria-label="Hủy hành trình"
                                onClick={() => setCancelTarget(j)}
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isAdminMode && (
        <>
          <AssignGuideModal
            show={Boolean(assignModalJourney)}
            journey={assignModalJourney}
            guides={guides}
            onClose={() => setAssignModalJourney(null)}
            onSuccess={() => setReloadKey((k) => k + 1)}
          />
          <CreateJourneyModal
            show={showCreateModal}
            guides={guides}
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => setReloadKey((k) => k + 1)}
          />
          <ReasonDialog
            show={Boolean(cancelTarget)}
            title="Hủy hành trình"
            description={
              cancelTarget
                ? `Nhập lý do hủy hành trình cho tour "${cancelTarget.tour_id?.title || ''}".`
                : ''
            }
            label="Lý do hủy hành trình"
            minLength={1}
            required
            confirmText="Xác nhận hủy"
            variant="danger"
            loading={cancelling}
            onConfirm={handleConfirmCancelJourney}
            onClose={() => !cancelling && setCancelTarget(null)}
          />
        </>
      )}
    </div>
  );
}

export default JourneyList;
