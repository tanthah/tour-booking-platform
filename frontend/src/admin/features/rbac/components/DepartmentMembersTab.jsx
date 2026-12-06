import { useState } from 'react';
import { Crown, ShieldCheck } from 'lucide-react';
import EffectivePermissionsModal from './EffectivePermissionsModal';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';

export default function DepartmentMembersTab({ members = [], catalog, onSetHead, onPermissionsSaved }) {
  const [selectedStaff, setSelectedStaff] = useState(null);

  return (
    <div style={{ background: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <h4 style={{ margin: '0 0 14px', fontSize: '15px' }}>Danh sách thành viên ({members.length})</h4>
      {members.length === 0 ? (
        <p style={{ color: '#64748b', fontSize: '14px' }}>Chưa có thành viên nào trong phòng ban này.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
              <th style={{ padding: '10px 8px' }}>Nhân viên</th>
              <th style={{ padding: '10px 8px' }}>Chức vụ</th>
              <th style={{ padding: '10px 8px' }}>Trạng thái</th>
              <th style={{ padding: '10px 8px' }}>Ngày vào phòng</th>
              <th style={{ padding: '10px 8px', textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '10px 8px' }}>
                  <div style={{ fontWeight: 600 }}>{m.full_name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>{m.email}</div>
                </td>
                <td style={{ padding: '10px 8px' }}>
                  {m.position === 'HEAD' ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700 }}>
                      <Crown size={12} /> Trưởng phòng
                    </span>
                  ) : (
                    <span style={{ background: '#f1f5f9', color: '#334155', padding: '3px 10px', borderRadius: '999px', fontSize: '12px' }}>Nhân viên</span>
                  )}
                </td>
                <td style={{ padding: '10px 8px' }}>{m.status}</td>
                <td style={{ padding: '10px 8px' }}>
                  {m.joined_department_at ? new Date(m.joined_department_at).toLocaleDateString('vi-VN') : '-'}
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                  <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <Can perform={PERMISSIONS.USER_VIEW}>
                      <button
                        type="button"
                        onClick={() => setSelectedStaff(m)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '6px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 600, fontSize: '12px' }}
                      >
                        <ShieldCheck size={13} /> Quyền hiệu lực
                      </button>
                    </Can>
                    <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
                      {m.position !== 'HEAD' ? (
                        <button
                          type="button"
                          onClick={() => onSetHead(m._id)}
                          style={{ padding: '5px 10px', borderRadius: '6px', background: '#fef3c7', color: '#92400e', fontWeight: 600, fontSize: '12px' }}
                        >
                          Chỉ định Trưởng phòng
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSetHead(null)}
                          style={{ padding: '5px 10px', borderRadius: '6px', background: '#fee2e2', color: '#b91c1c', fontWeight: 600, fontSize: '12px' }}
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
      )}

      {selectedStaff && (
        <EffectivePermissionsModal
          staff={selectedStaff}
          catalog={catalog}
          onClose={() => setSelectedStaff(null)}
          onSaved={onPermissionsSaved}
        />
      )}
    </div>
  );
}
