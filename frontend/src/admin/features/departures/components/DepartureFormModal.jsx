import React from 'react';
import { History, AlertTriangle } from 'lucide-react';

/**
 * DepartureFormModal — Modal tạo/sửa đợt khởi hành và xem lịch sử thay đổi điểm tập trung (DepartureChangeLog).
 */
function DepartureFormModal({
  show,
  onClose,
  editingDep,
  formData,
  onChange,
  onSubmit,
  modalTab,
  setModalTab,
  changeLogs = [],
  loadingLogs = false,
  isMeetingPointChanged = false,
  initialMeetingPoint = '',
  statusOptions = ['OPEN'],
  statusMap = {},
  canUpdate = true,
}) {
  if (!show) return null;

  const isReadOnlyForm = Boolean(editingDep && !canUpdate);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        className="card"
        style={{
          width: '640px',
          maxWidth: '96%',
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: '24px',
          borderRadius: '12px',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.25rem' }}>
            {editingDep ? 'Chỉnh sửa lịch khởi hành' : 'Thêm lịch khởi hành mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: '#64748b',
            }}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        {/* Modal Tabs Navigation */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            borderBottom: '1px solid #e2e8f0',
            marginBottom: '20px',
          }}
        >
          <button
            type="button"
            onClick={() => setModalTab('form')}
            style={{
              padding: '8px 16px',
              background: 'none',
              border: 'none',
              borderBottom: modalTab === 'form' ? '2px solid #2563eb' : '2px solid transparent',
              color: modalTab === 'form' ? '#2563eb' : '#64748b',
              fontWeight: modalTab === 'form' ? 600 : 500,
              cursor: 'pointer',
              fontSize: '0.9rem',
            }}
          >
            Thông tin lịch khởi hành
          </button>
          {editingDep && (
            <button
              type="button"
              onClick={() => setModalTab('logs')}
              style={{
                padding: '8px 16px',
                background: 'none',
                border: 'none',
                borderBottom: modalTab === 'logs' ? '2px solid #2563eb' : '2px solid transparent',
                color: modalTab === 'logs' ? '#2563eb' : '#64748b',
                fontWeight: modalTab === 'logs' ? 600 : 500,
                cursor: 'pointer',
                fontSize: '0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <History size={15} />
              Lịch sử thay đổi điểm tập trung ({changeLogs.length})
            </button>
          )}
        </div>

        {/* TAB CONTENT */}
        {modalTab === 'logs' ? (
          <div>
            <h4 style={{ fontSize: '1rem', marginBottom: '12px', color: '#1e293b' }}>
              Lịch sử thay đổi địa điểm tập trung (DepartureChangeLog)
            </h4>
            {loadingLogs ? (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Đang tải lịch sử...</p>
            ) : changeLogs.length === 0 ? (
              <div
                style={{
                  padding: '24px',
                  background: '#f8fafc',
                  borderRadius: '8px',
                  textAlign: 'center',
                  color: '#94a3b8',
                  fontSize: '0.9rem',
                }}
              >
                Chưa có lần thay đổi địa điểm tập trung nào được ghi nhận.
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                }}
              >
                {changeLogs.map((log) => (
                  <div
                    key={log._id}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '14px 16px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '6px',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span style={{ color: '#475569', fontWeight: 600 }}>
                        👤 {log.changed_by?.full_name || log.changed_by?.email || 'Quản trị viên'}
                      </span>
                      <span style={{ color: '#94a3b8' }}>
                        ⏱ {new Date(log.changed_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', marginBottom: '6px' }}>
                      <span style={{ color: '#991b1b', textDecoration: 'line-through' }}>
                        {log.old_value}
                      </span>
                      <span style={{ margin: '0 8px', color: '#64748b' }}>➔</span>
                      <strong style={{ color: '#166534' }}>{log.new_value}</strong>
                    </div>
                    <div
                      style={{
                        fontSize: '0.85rem',
                        color: '#334155',
                        background: '#fff',
                        padding: '6px 10px',
                        borderRadius: '4px',
                        borderLeft: '3px solid #2563eb',
                      }}
                    >
                      <strong>Lý do:</strong> {log.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '24px',
                borderTop: '1px solid #e2e8f0',
                paddingTop: '16px',
              }}
            >
              <button type="button" className="btn btn-outline" onClick={() => setModalTab('form')}>
                Quay lại thông tin đợt
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label className="form-label">Ngày & Giờ tour bắt đầu *</label>
              <input
                type="datetime-local"
                name="start_datetime"
                className="form-control"
                value={formData.start_datetime}
                onChange={onChange}
                required
                disabled={isReadOnlyForm || Boolean(editingDep && editingDep.booked_slots > 0)}
              />
              {editingDep && editingDep.booked_slots > 0 ? (
                <small style={{ color: 'var(--text-muted)' }}>
                  Lịch đã có {editingDep.booked_slots} khách đặt nên không thể đổi ngày giờ.
                </small>
              ) : (
                <small style={{ color: 'var(--text-muted)' }}>
                  Thống nhất theo giờ Việt Nam (Asia/Ho_Chi_Minh).
                </small>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">
                📍 Địa điểm tập trung của đoàn *{' '}
                {isMeetingPointChanged && <span style={{ color: '#ea580c' }}>(Đã thay đổi)</span>}
              </label>
              <input
                type="text"
                name="meeting_point"
                className="form-control"
                value={formData.meeting_point}
                onChange={onChange}
                placeholder="VD: Cột số 12, Ga Quốc Nội, Sân bay Tân Sơn Nhất, TP.HCM"
                required
                disabled={isReadOnlyForm}
              />
              <small style={{ color: 'var(--text-muted)' }}>
                Địa chỉ/mô tả rõ ràng để khách tự di chuyển và có mặt đúng giờ.
              </small>
            </div>

            {isMeetingPointChanged && (
              <div
                className="form-group"
                style={{
                  background: '#fff1f2',
                  padding: '14px',
                  borderRadius: '8px',
                  border: '1px solid #fecdd3',
                  marginBottom: '16px',
                }}
              >
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                  <AlertTriangle size={18} color="#be123c" />
                  <strong style={{ color: '#9f1239' }}>
                    Lý do thay đổi địa điểm tập trung * (Bắt buộc)
                  </strong>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#881337', marginBottom: '6px' }}>
                  Địa điểm cũ: <em>{initialMeetingPoint || '(Chưa cấu hình)'}</em>
                </div>
                <textarea
                  name="meeting_point_change_reason"
                  className="form-control"
                  rows={2}
                  value={formData.meeting_point_change_reason}
                  onChange={onChange}
                  placeholder="VD: Do đối tác sửa chữa sảnh đón, dời điểm tập trung sang Cột 15..."
                  required
                  disabled={isReadOnlyForm}
                />
                <small style={{ color: '#be123c', fontSize: '0.78rem', display: 'block', marginTop: '4px' }}>
                  Lý do này sẽ được ghi vào lịch sử và gửi trực tiếp qua email thông báo cho khách hàng đã đặt tour.
                </small>
              </div>
            )}

            <div className="form-row" style={{ display: 'flex', gap: '16px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Tổng số khách tối đa *</label>
                <input
                  type="number"
                  name="total_slots"
                  className="form-control"
                  value={formData.total_slots}
                  onChange={onChange}
                  min={
                    editingDep
                      ? editingDep.booked_slots + editingDep.reserved_slots || 1
                      : 1
                  }
                  required
                  disabled={isReadOnlyForm}
                />
                {editingDep && editingDep.booked_slots + editingDep.reserved_slots > 0 ? (
                  <small style={{ color: '#b45309' }}>
                    Tối thiểu {editingDep.booked_slots + editingDep.reserved_slots} khách (đã đặt:{' '}
                    {editingDep.booked_slots}, giữ tạm: {editingDep.reserved_slots}).
                  </small>
                ) : (
                  <small style={{ color: 'var(--text-muted)' }}>
                    Số lượng khách cố định do Admin sắp xếp cho đợt này.
                  </small>
                )}
              </div>

              {editingDep && (
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label">Trạng thái đợt</label>
                  <select
                    name="status"
                    className="form-control"
                    value={formData.status}
                    onChange={onChange}
                    disabled={isReadOnlyForm}
                  >
                    {statusOptions.map((st) => (
                      <option key={st} value={st}>
                        {statusMap[st]?.label || st} ({st})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                marginTop: '24px',
                borderTop: '1px solid #e2e8f0',
                paddingTop: '16px',
              }}
            >
              <button type="button" className="btn btn-outline" onClick={onClose}>
                {isReadOnlyForm ? 'Đóng' : 'Hủy'}
              </button>
              {!isReadOnlyForm && (
                <button type="submit" className="btn btn-primary">
                  {editingDep ? 'Lưu lịch khởi hành' : 'Tạo lịch khởi hành'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default DepartureFormModal;
