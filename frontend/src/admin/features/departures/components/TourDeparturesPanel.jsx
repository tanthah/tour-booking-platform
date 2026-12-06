import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, History, AlertTriangle, MapPin } from 'lucide-react';
import adminDeparturesApi from '../api/departures.api';
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminDataTable,
  Can,
  ConfirmDialog,
  GlobalAlert,
  StatusBadge,
} from '../../../shared/components';
import { usePermission } from '../../../shared/hooks/usePermission';
import SeatProgress from './SeatProgress';
import LowSeatWarning from './LowSeatWarning';
import DepartureFormModal from './DepartureFormModal';

const STATUS_TRANSITIONS = {
  OPEN: ['CLOSED', 'CANCELLED'],
  FULL: ['OPEN', 'CLOSED'],
  CLOSED: ['OPEN'],
  CANCELLED: [],
};

const DEPARTURE_STATUS_MAP = {
  OPEN: { label: 'Mở bán', tone: 'success' },
  FULL: { label: 'Hết chỗ', tone: 'warning' },
  CLOSED: { label: 'Đóng', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success' },
};

const INITIAL_FORM_STATE = {
  start_datetime: '',
  meeting_point: '',
  total_slots: 30,
  status: 'OPEN',
  meeting_point_change_reason: '',
};

const toDatetimeLocal = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

/**
 * TourDeparturesPanel — Quản lý danh sách Lịch Khởi Hành của một Tour (Admin).
 */
function TourDeparturesPanel({ productId, autoOpenAdd = false }) {
  const { hasPerm } = usePermission();
  const { showSuccess, showWarning, showError } = useAdminFeedback();

  const [departures, setDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState('form');
  const [editingDep, setEditingDep] = useState(null);
  const [changeLogs, setChangeLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchDepartures = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminDeparturesApi.getDeparturesByTour(productId);
      setDepartures(res?.data?.departures || []);
    } catch (err) {
      setError(parseAdminError(err, 'Không thể tải danh sách lịch khởi hành'));
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchDepartures();
  }, [fetchDepartures]);

  const loadChangeLogs = async (departureId) => {
    try {
      setLoadingLogs(true);
      const res = await adminDeparturesApi.getChangeLogs(departureId);
      setChangeLogs(res?.data || []);
    } catch {
      setChangeLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  };

  const openAddModal = useCallback(() => {
    setEditingDep(null);
    setChangeLogs([]);
    setModalTab('form');
    setModalError('');
    const tomorrow = new Date(Date.now() + 86400000);
    setFormData({
      ...INITIAL_FORM_STATE,
      start_datetime: toDatetimeLocal(tomorrow.toISOString()),
    });
    setShowModal(true);
  }, []);

  useEffect(() => {
    if (autoOpenAdd && hasPerm('schedule.create')) {
      openAddModal();
    }
  }, [autoOpenAdd, hasPerm, openAddModal]);

  const openEditModal = (dep, initialTab = 'form') => {
    setEditingDep(dep);
    setModalTab(initialTab);
    setModalError('');
    setFormData({
      start_datetime: toDatetimeLocal(dep.start_datetime || dep.departure_date),
      meeting_point: dep.meeting_point || dep.meeting_point_address || '',
      total_slots: dep.total_slots || 0,
      status: dep.status || 'OPEN',
      meeting_point_change_reason: '',
    });
    setShowModal(true);
    loadChangeLogs(dep._id);
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'number' ? Number(value) : value }));
  };

  const initialMeetingPoint = (
    editingDep?.meeting_point ||
    editingDep?.meeting_point_address ||
    ''
  ).trim();
  const isMeetingPointChanged = Boolean(
    editingDep && (formData.meeting_point || '').trim() !== initialMeetingPoint
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!formData.start_datetime) {
      setModalError('Vui lòng chọn ngày và giờ bắt đầu tour.');
      return;
    }
    if (!formData.meeting_point.trim()) {
      setModalError('Vui lòng nhập địa điểm tập trung.');
      return;
    }
    if (isMeetingPointChanged && !formData.meeting_point_change_reason.trim()) {
      setModalError(
        'Vui lòng nhập lý do thay đổi địa điểm tập trung để lưu lịch sử và thông báo cho khách hàng đã đặt tour.'
      );
      return;
    }

    try {
      setSubmitting(true);
      const dateIso = new Date(formData.start_datetime).toISOString();

      if (editingDep) {
        const updatePayload = {
          meeting_point: formData.meeting_point.trim(),
          total_slots: Number(formData.total_slots),
        };
        if (isMeetingPointChanged) {
          updatePayload.meeting_point_change_reason = formData.meeting_point_change_reason.trim();
        }
        if (editingDep.booked_slots === 0) {
          updatePayload.start_datetime = dateIso;
        }

        await adminDeparturesApi.updateDeparture(editingDep._id, updatePayload);
        if (formData.status !== editingDep.status) {
          await adminDeparturesApi.changeDepartureStatus(editingDep._id, formData.status);
        }

        showSuccess(
          isMeetingPointChanged
            ? 'Cập nhật lịch khởi hành thành công! Đã ghi nhận lịch sử và gửi email thông báo cho khách hàng.'
            : 'Cập nhật lịch khởi hành thành công!'
        );
      } else {
        await adminDeparturesApi.createDeparture(productId, {
          start_datetime: dateIso,
          meeting_point: formData.meeting_point.trim(),
          total_slots: Number(formData.total_slots),
        });
        showSuccess('Tạo lịch khởi hành thành công.');
      }

      setShowModal(false);
      fetchDepartures();
    } catch (err) {
      const msg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((item) => item.message).join('. ')
          : getErrorMessage(err, 'Lỗi lưu lịch khởi hành');
      setModalError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestDelete = (dep) => {
    if (dep.booked_slots > 0) {
      showWarning('Không thể xóa lịch khởi hành đã có khách đặt chỗ.');
      return;
    }
    setDeleteTarget(dep);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await adminDeparturesApi.deleteDeparture(deleteTarget._id);
      showSuccess('Đã xóa lịch khởi hành thành công.');
      setDeleteTarget(null);
      fetchDepartures();
    } catch (err) {
      showError(getErrorMessage(err, 'Lỗi khi xóa lịch khởi hành'));
    } finally {
      setDeleting(false);
    }
  };

  const statusOptions = editingDep
    ? [editingDep.status, ...(STATUS_TRANSITIONS[editingDep.status] || [])]
    : ['OPEN'];

  const lowSeatCount = departures.filter((dep) => dep.is_low_seat).length;

  const columns = [
    {
      key: 'start_datetime',
      title: 'Ngày giờ bắt đầu',
      render: (dep) => (
        <div className="admin-stack-sm">
          <div className="admin-cell-strong">
            {new Date(dep.start_datetime || dep.departure_date).toLocaleString('vi-VN', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </div>
          <LowSeatWarning departure={dep} />
        </div>
      ),
    },
    {
      key: 'meeting_point',
      title: 'Địa điểm tập trung',
      render: (dep) => {
        const point = dep.meeting_point || dep.meeting_point_address;
        return (
          <span className="admin-row-gap-sm" title={point || 'Chưa thiết lập'}>
            {point ? (
              <>
                <MapPin size={14} className="admin-text-primary" aria-hidden="true" />
                <span>{point.length > 35 ? `${point.slice(0, 35)}...` : point}</span>
              </>
            ) : (
              <span className="admin-cell-sub fst-italic">Chưa thiết lập</span>
            )}
          </span>
        );
      },
    },
    {
      key: 'capacity',
      title: 'Tiến độ chỗ ngồi',
      width: '200px',
      render: (dep) => (
        <SeatProgress
          totalSlots={dep.total_slots}
          bookedSlots={dep.booked_slots}
          reservedSlots={dep.reserved_slots}
          availableSlots={dep.remaining_slots ?? dep.available_slots}
        />
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái',
      width: '120px',
      render: (dep) => <StatusBadge status={dep.status} statusMap={DEPARTURE_STATUS_MAP} />,
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '130px',
      align: 'center',
      render: (dep) => (
        <div className="action-btns">
          <button
            type="button"
            className="icon-btn view"
            title="Xem lịch sử thay đổi"
            aria-label="Xem lịch sử thay đổi"
            onClick={() => openEditModal(dep, 'logs')}
          >
            <History size={16} aria-hidden="true" />
          </button>
          <Can perform="schedule.update">
            <button
              type="button"
              className="icon-btn edit"
              title="Chỉnh sửa lịch khởi hành"
              aria-label="Chỉnh sửa lịch khởi hành"
              onClick={() => openEditModal(dep, 'form')}
            >
              <Edit2 size={16} aria-hidden="true" />
            </button>
          </Can>
          <Can perform="schedule.delete">
            <button
              type="button"
              className="icon-btn delete"
              title={
                dep.booked_slots > 0 ? 'Đã có khách đặt (không thể xóa)' : 'Xóa lịch khởi hành'
              }
              aria-label="Xóa lịch khởi hành"
              onClick={() => handleRequestDelete(dep)}
              disabled={dep.booked_slots > 0}
              style={dep.booked_slots > 0 ? { opacity: 0.4 } : undefined}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div className="card">
      <div className="admin-panel-header">
        <h3 className="admin-panel-title">Danh sách lịch khởi hành ({departures.length})</h3>
        <Can perform="schedule.create">
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={18} aria-hidden="true" />
            <span>Thêm lịch khởi hành</span>
          </button>
        </Can>
      </div>

      {lowSeatCount > 0 && !loading && (
        <div className="admin-accent-banner" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Có <strong>{lowSeatCount}</strong> đợt khởi hành đang gần hết chỗ. Vui lòng theo dõi sức
            chứa hoặc mở thêm lịch mới.
          </span>
        </div>
      )}

      {departures.length === 0 && !loading && !error && (
        <GlobalAlert
          variant="warning"
          message="Chuyến đi này chưa có lịch khởi hành nào. Hãy tạo lịch để khách hàng có thể đặt chỗ."
        >
          <Can perform="schedule.create">
            <div className="mt-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={14} aria-hidden="true" />
                <span>Thêm ngày đi ngay</span>
              </button>
            </div>
          </Can>
        </GlobalAlert>
      )}

      <AdminDataTable
        columns={columns}
        data={departures}
        loading={loading}
        error={error}
        onRetry={fetchDepartures}
        emptyText="Chưa có lịch khởi hành nào."
        hideStt={true}
      />

      <DepartureFormModal
        show={showModal}
        onClose={() => setShowModal(false)}
        editingDep={editingDep}
        formData={formData}
        onChange={handleChange}
        onSubmit={handleSubmit}
        modalTab={modalTab}
        setModalTab={setModalTab}
        changeLogs={changeLogs}
        loadingLogs={loadingLogs}
        isMeetingPointChanged={isMeetingPointChanged}
        initialMeetingPoint={initialMeetingPoint}
        statusOptions={statusOptions}
        statusMap={DEPARTURE_STATUS_MAP}
        canUpdate={hasPerm('schedule.update')}
        submitting={submitting}
        error={modalError}
        onClearError={() => setModalError('')}
      />

      <ConfirmDialog
        show={Boolean(deleteTarget)}
        title="Xóa lịch khởi hành"
        description="Bạn có chắc chắn muốn xóa lịch khởi hành này?"
        confirmText="Xóa lịch"
        variant="danger"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default TourDeparturesPanel;
