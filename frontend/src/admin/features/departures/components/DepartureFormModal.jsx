import {
  AlertTriangle,
  ArrowRight,
  Clock,
  History,
  MapPin,
  User,
} from 'lucide-react';
import {
  AdminModal,
  EmptyState,
  GlobalAlert,
  LoadingState,
} from '../../../shared/components';

/**
 * DepartureFormModal — Modal tạo/sửa đợt khởi hành và xem lịch sử thay đổi điểm tập trung.
 * Sử dụng khung chuẩn `AdminModal`.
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
  submitting = false,
  error = '',
  onClearError,
}) {
  const isReadOnlyForm = Boolean(editingDep && !canUpdate);

  const footer =
    modalTab === 'logs' ? (
      <button type="button" className="btn btn-secondary" onClick={() => setModalTab('form')}>
        Quay lại thông tin đợt
      </button>
    ) : (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onClose}
          disabled={submitting}
        >
          {isReadOnlyForm ? 'Đóng' : 'Hủy'}
        </button>
        {!isReadOnlyForm && (
          <button
            type="submit"
            form="departure-modal-form"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Đang lưu...'
              : editingDep
                ? 'Lưu lịch khởi hành'
                : 'Tạo lịch khởi hành'}
          </button>
        )}
      </>
    );

  return (
    <AdminModal
      show={show}
      onClose={onClose}
      title={editingDep ? 'Chỉnh sửa lịch khởi hành' : 'Thêm lịch khởi hành mới'}
      size="lg"
      loading={submitting}
      footer={footer}
    >
      <div className="admin-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={modalTab === 'form'}
          onClick={() => setModalTab('form')}
          className={`admin-tab-btn ${modalTab === 'form' ? 'is-active' : ''}`.trim()}
        >
          Thông tin lịch khởi hành
        </button>
        {editingDep && (
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'logs'}
            onClick={() => setModalTab('logs')}
            className={`admin-tab-btn admin-row-gap-sm ${modalTab === 'logs' ? 'is-active' : ''}`.trim()}
          >
            <History size={15} aria-hidden="true" />
            <span>Lịch sử thay đổi điểm tập trung ({changeLogs.length})</span>
          </button>
        )}
      </div>

      {modalTab === 'logs' ? (
        <div>
          {loadingLogs ? (
            <LoadingState compact message="Đang tải lịch sử thay đổi..." />
          ) : changeLogs.length === 0 ? (
            <EmptyState
              compact
              title="Chưa có lần thay đổi địa điểm tập trung nào được ghi nhận."
            />
          ) : (
            <div className="admin-changelog-list">
              {changeLogs.map((log) => (
                <div key={log._id} className="admin-changelog-item">
                  <div className="admin-changelog-meta">
                    <span className="admin-row-gap-sm admin-cell-strong">
                      <User size={14} aria-hidden="true" />
                      <span>
                        {log.changed_by?.full_name || log.changed_by?.email || 'Quản trị viên'}
                      </span>
                    </span>
                    <span className="admin-row-gap-sm">
                      <Clock size={14} aria-hidden="true" />
                      <span>{new Date(log.changed_at).toLocaleString('vi-VN')}</span>
                    </span>
                  </div>
                  <div className="admin-changelog-diff">
                    <span className="admin-text-danger text-decoration-line-through">
                      {log.old_value}
                    </span>
                    <ArrowRight size={14} className="admin-text-muted" aria-hidden="true" />
                    <strong className="text-success">{log.new_value}</strong>
                  </div>
                  <div className="admin-changelog-reason">
                    <strong>Lý do:</strong> {log.reason}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <form id="departure-modal-form" onSubmit={onSubmit}>
          {error && <GlobalAlert variant="danger" message={error} onClose={onClearError} />}

          <div className="form-group">
            <label className="form-label" htmlFor="dep-start-datetime">
              Ngày &amp; Giờ tour bắt đầu <span className="admin-required-mark">*</span>
            </label>
            <input
              id="dep-start-datetime"
              type="datetime-local"
              name="start_datetime"
              className="form-control"
              value={formData.start_datetime}
              onChange={onChange}
              required
              disabled={isReadOnlyForm || Boolean(editingDep && editingDep.booked_slots > 0)}
            />
            {editingDep && editingDep.booked_slots > 0 ? (
              <small className="admin-field-help">
                Lịch đã có {editingDep.booked_slots} khách đặt nên không thể đổi ngày giờ.
              </small>
            ) : (
              <small className="admin-field-help">
                Thống nhất theo giờ Việt Nam (Asia/Ho_Chi_Minh).
              </small>
            )}
          </div>

          <div className="form-group">
            <label className="form-label admin-row-gap-sm" htmlFor="dep-meeting-point">
              <MapPin size={14} className="admin-text-primary" aria-hidden="true" />
              <span>
                Địa điểm tập trung của đoàn <span className="admin-required-mark">*</span>
              </span>
              {isMeetingPointChanged && <span className="admin-text-accent">(Đã thay đổi)</span>}
            </label>
            <input
              id="dep-meeting-point"
              type="text"
              name="meeting_point"
              className="form-control"
              value={formData.meeting_point}
              onChange={onChange}
              placeholder="VD: Cột số 12, Ga Quốc Nội, Sân bay Tân Sơn Nhất, TP.HCM"
              required
              disabled={isReadOnlyForm}
            />
            <small className="admin-field-help">
              Địa chỉ/mô tả rõ ràng để khách tự di chuyển và có mặt đúng giờ.
            </small>
          </div>

          {isMeetingPointChanged && (
            <div className="admin-danger-callout">
              <div className="admin-row-gap-sm mb-2 admin-text-danger">
                <AlertTriangle size={16} aria-hidden="true" />
                <strong>Lý do thay đổi địa điểm tập trung * (Bắt buộc)</strong>
              </div>
              <div className="admin-cell-sub mb-2">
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
              <small className="admin-field-error d-block mt-1">
                Lý do này sẽ được ghi vào lịch sử và gửi trực tiếp qua email thông báo cho khách
                hàng đã đặt tour.
              </small>
            </div>
          )}

          <div className="form-row">
            <div className="form-group form-col">
              <label className="form-label" htmlFor="dep-total-slots">
                Tổng số khách tối đa <span className="admin-required-mark">*</span>
              </label>
              <input
                id="dep-total-slots"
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
                <small className="admin-text-accent d-block mt-1">
                  Tối thiểu {editingDep.booked_slots + editingDep.reserved_slots} khách (đã đặt:{' '}
                  {editingDep.booked_slots}, giữ tạm: {editingDep.reserved_slots}).
                </small>
              ) : (
                <small className="admin-field-help">
                  Số lượng khách cố định do Admin sắp xếp cho đợt này.
                </small>
              )}
            </div>

            {editingDep && (
              <div className="form-group form-col">
                <label className="form-label" htmlFor="dep-status">
                  Trạng thái đợt
                </label>
                <select
                  id="dep-status"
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
        </form>
      )}
    </AdminModal>
  );
}

export default DepartureFormModal;
