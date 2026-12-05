import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, History, AlertTriangle } from 'lucide-react';
import adminDeparturesApi from '../api/departures.api';
import { AdminDataTable, StatusBadge } from '../../../shared/components';
import Can from '../../../shared/components/Can';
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
  OPEN: { label: 'Mở bán', className: 'status-active' },
  FULL: { label: 'Hết chỗ', className: 'status-draft' },
  CLOSED: { label: 'Đóng', className: 'status-inactive' },
  CANCELLED: { label: 'Đã hủy', className: 'status-inactive' },
  COMPLETED: { label: 'Hoàn thành', className: 'status-active' },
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
 * - Hiển thị thanh tiến độ chỗ (SeatProgress) & cảnh báo gần hết chỗ (LowSeatWarning).
 * - Kiểm soát quyền chặt chẽ bằng `<Can perform="schedule.create" | "schedule.update" | "schedule.delete">` (HIGH-09).
 */
function TourDeparturesPanel({ productId, autoOpenAdd = false }) {
  const { hasPerm } = usePermission();
  const [departures, setDepartures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState('form');
  const [editingDep, setEditingDep] = useState(null);
  const [changeLogs, setChangeLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);

  const fetchDepartures = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminDeparturesApi.getDeparturesByTour(productId);
      setDepartures(res?.data?.departures || []);
    } catch (error) {
      alert(error?.message || 'Không thể tải danh sách lịch khởi hành');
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
    } catch (err) {
      console.error('Không thể tải lịch sử thay đổi:', err);
      setChangeLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  };

  const openAddModal = useCallback(() => {
    setEditingDep(null);
    setChangeLogs([]);
    setModalTab('form');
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

  const initialMeetingPoint = (editingDep?.meeting_point || editingDep?.meeting_point_address || '').trim();
  const isMeetingPointChanged = Boolean(
    editingDep && (formData.meeting_point || '').trim() !== initialMeetingPoint
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.start_datetime) {
      alert('Vui lòng chọn ngày và giờ bắt đầu tour');
      return;
    }
    if (!formData.meeting_point.trim()) {
      alert('Vui lòng nhập địa điểm tập trung');
      return;
    }
    if (isMeetingPointChanged && !formData.meeting_point_change_reason.trim()) {
      alert('Vui lòng nhập lý do thay đổi địa điểm tập trung để lưu lịch sử và thông báo cho khách hàng đã đặt tour.');
      return;
    }

    try {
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

        alert(
          'Cập nhật lịch khởi hành thành công!' +
            (isMeetingPointChanged
              ? '\nĐã ghi nhận lịch sử thay đổi và gửi email thông báo cho khách hàng có booking.'
              : '')
        );
      } else {
        await adminDeparturesApi.createDeparture(productId, {
          start_datetime: dateIso,
          meeting_point: formData.meeting_point.trim(),
          total_slots: Number(formData.total_slots),
        });
        alert('Tạo lịch khởi hành thành công');
      }

      setShowModal(false);
      fetchDepartures();
    } catch (err) {
      const msg =
        Array.isArray(err?.errors) && err.errors.length > 0
          ? err.errors.map((item) => item.message).join('\n')
          : err?.message || 'Lỗi lưu lịch khởi hành';
      alert(msg);
    }
  };

  const handleDelete = async (dep) => {
    if (dep.booked_slots > 0) {
      return alert('Không thể xóa lịch khởi hành đã có khách đặt chỗ.');
    }
    if (!window.confirm('Bạn có chắc chắn muốn xóa lịch khởi hành này?')) return;
    try {
      await adminDeparturesApi.deleteDeparture(dep._id);
      alert('Đã xóa lịch khởi hành thành công');
      fetchDepartures();
    } catch (err) {
      alert(err?.message || 'Lỗi khi xóa lịch khởi hành');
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
        <div>
          <div style={{ fontWeight: 600 }}>
            {new Date(dep.start_datetime || dep.departure_date).toLocaleString('vi-VN', {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </div>
          <div style={{ marginTop: '4px' }}>
            <LowSeatWarning departure={dep} />
          </div>
        </div>
      ),
    },
    {
      key: 'meeting_point',
      title: 'Địa điểm tập trung',
      render: (dep) => {
        const point = dep.meeting_point || dep.meeting_point_address;
        return (
          <span
            style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            title={point || 'Chưa thiết lập'}
          >
            {point ? (
              <span style={{ color: '#1e293b' }}>
                📍 {point.length > 35 ? `${point.slice(0, 35)}...` : point}
              </span>
            ) : (
              <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Chưa thiết lập</span>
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
            <History size={16} />
          </button>
          <Can perform="schedule.update">
            <button
              type="button"
              className="icon-btn edit"
              title="Chỉnh sửa lịch khởi hành"
              aria-label="Chỉnh sửa lịch khởi hành"
              onClick={() => openEditModal(dep, 'form')}
            >
              <Edit2 size={16} />
            </button>
          </Can>
          <Can perform="schedule.delete">
            <button
              type="button"
              className="icon-btn delete"
              title={dep.booked_slots > 0 ? 'Đã có khách đặt (không thể xóa)' : 'Xóa lịch khởi hành'}
              aria-label="Xóa lịch khởi hành"
              onClick={() => handleDelete(dep)}
              disabled={dep.booked_slots > 0}
              style={{ opacity: dep.booked_slots > 0 ? 0.4 : 1 }}
            >
              <Trash2 size={16} />
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h3 style={{ margin: 0 }}>Danh sách lịch khởi hành ({departures.length})</h3>
        <Can perform="schedule.create">
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={18} /> <span>Thêm lịch khởi hành</span>
          </button>
        </Can>
      </div>

      {lowSeatCount > 0 && !loading && (
        <div
          style={{
            padding: '10px 14px',
            background: '#fff7ed',
            border: '1px solid #fed7aa',
            borderRadius: '8px',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#c2410c',
            fontSize: '0.875rem',
            fontWeight: 500,
          }}
        >
          <AlertTriangle size={16} />
          <span>
            Có <strong>{lowSeatCount}</strong> đợt khởi hành đang gần hết chỗ. Vui lòng theo dõi sức chứa hoặc mở thêm lịch mới.
          </span>
        </div>
      )}

      {departures.length === 0 && !loading && (
        <div
          style={{
            padding: '12px 16px',
            background: '#fffbeb',
            border: '1px solid #fef3c7',
            borderRadius: '8px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ color: '#b45309', fontSize: '0.875rem' }}>
            ⚠️ Chuyến đi này chưa có lịch khởi hành nào. Hãy tạo lịch để khách hàng có thể đặt chỗ!
          </span>
          <Can perform="schedule.create">
            <button
              type="button"
              className="btn btn-primary"
              onClick={openAddModal}
              style={{ padding: '6px 12px', fontSize: '0.85rem' }}
            >
              + Thêm ngày đi ngay
            </button>
          </Can>
        </div>
      )}

      <AdminDataTable
        columns={columns}
        data={departures}
        loading={loading}
        emptyText="Chưa có lịch khởi hành nào"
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
      />
    </div>
  );
}

export default TourDeparturesPanel;
