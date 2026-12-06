import { useState } from 'react';
import { Crown, ShieldCheck } from 'lucide-react';
import EffectivePermissionsModal from './EffectivePermissionsModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { StatusBadge, EmptyState } from '../../../shared/components';

const MEMBER_STATUS_MAP = {
  ACTIVE: { tone: 'success', label: 'ACTIVE' },
  LOCKED: { tone: 'danger', label: 'LOCKED' },
  INACTIVE: { tone: 'neutral', label: 'INACTIVE' },
};

export default function DepartmentMembersTab({
  members = [],
  catalog,
  onSetHead,
  onPermissionsSaved,
}) {
  const [selectedStaff, setSelectedStaff] = useState(null);

  return (
    <div className="card">
      <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
        Danh sách thành viên ({members.length})
      </h4>

      {members.length === 0 ? (
        <EmptyState compact title="Chưa có thành viên nào trong phòng ban này." />
      ) : (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Chức vụ</th>
                <th>Trạng thái</th>
                <th>Ngày vào phòng</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m._id}>
                  <td>
                    <div className="admin-cell-strong">{m.full_name}</div>
                    <div className="admin-cell-sub">{m.email}</div>
                  </td>
                  <td>
                    {m.position === 'HEAD' ? (
                      <StatusBadge
                        tone="warning"
                        label={
                          <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                            <Crown size={12} /> Trưởng phòng
                          </span>
                        }
                      />
                    ) : (
                      <StatusBadge tone="neutral" label="Nhân viên" />
                    )}
                  </td>
                  <td>
                    <StatusBadge status={m.status} statusMap={MEMBER_STATUS_MAP} />
                  </td>
                  <td>
                    {m.joined_department_at
                      ? new Date(m.joined_department_at).toLocaleDateString('vi-VN')
                      : '-'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div
                      className="admin-row-gap-sm"
                      style={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}
                    >
                      <Can perform={PERMISSIONS.USER_VIEW}>
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setSelectedStaff(m)}
                        >
                          <ShieldCheck size={13} /> Quyền hiệu lực
                        </button>
                      </Can>
                      <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
                        {m.position !== 'HEAD' ? (
                          <button
                            type="button"
                            className="btn btn-warning btn-sm"
                            onClick={() => onSetHead(m._id, m)}
                          >
                            Chỉ định Trưởng phòng
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => onSetHead(null, m)}
                          >
                            Gỡ chức Trưởng phòng
                          </button>
                        )}
                      </Can>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedStaff && (
        <EffectivePermissionsModal
          show
          staff={selectedStaff}
          catalog={catalog}
          onClose={() => setSelectedStaff(null)}
          onSaved={onPermissionsSaved}
        />
      )}
    </div>
  );
}
