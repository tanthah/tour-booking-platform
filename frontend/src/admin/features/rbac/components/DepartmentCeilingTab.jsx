import { useState } from 'react';
import { Save } from 'lucide-react';
import PermissionMatrix from './PermissionMatrix';
import Can from '../../../shared/components/Can';
import { PERMISSIONS, MANDATORY_DEPT_PERMISSIONS } from '../../../shared/constants/permission-keys';

export default function DepartmentCeilingTab({
  catalog,
  ceilingPerms,
  headPerms,
  onChangeCeiling,
  onChangeHead,
  onSave,
  saving,
}) {
  const [permSubTab, setPermSubTab] = useState('ceiling');

  return (
    <div style={{ background: '#fff', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setPermSubTab('ceiling')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13px',
              background: permSubTab === 'ceiling' ? '#2563eb' : '#f1f5f9',
              color: permSubTab === 'ceiling' ? '#fff' : '#334155',
            }}
          >
            Trần quyền phòng ({ceilingPerms.length})
          </button>
          <button
            type="button"
            onClick={() => setPermSubTab('head_base')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13px',
              background: permSubTab === 'head_base' ? '#2563eb' : '#f1f5f9',
              color: permSubTab === 'head_base' ? '#fff' : '#334155',
            }}
          >
            Quyền nền Trưởng phòng ({headPerms.filter((p) => ceilingPerms.includes(p)).length})
          </button>
        </div>
        <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '8px',
              background: '#16a34a',
              color: '#fff',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu cấu hình quyền'}
          </button>
        </Can>
      </div>

      <div style={{ fontSize: '12px', color: '#475569', background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', marginBottom: '14px' }}>
        {permSubTab === 'ceiling'
          ? 'Trần quyền là giới hạn tối đa của phòng. Các quyền có nhãn "Opt-in TP" (staff.create, refund.approve, refund.process) mặc định tắt — bật vào trần để trao cho Trưởng phòng khi cần.'
          : 'Quyền nền Trưởng phòng là tập quyền Trưởng phòng tự động có khi nhậm chức (luôn là tập con của trần quyền phòng).'}
      </div>

      {permSubTab === 'ceiling' ? (
        <PermissionMatrix
          catalog={catalog}
          selected={ceilingPerms}
          onChange={onChangeCeiling}
          mode="ceiling"
          lockedCodes={catalog?.mandatory_dept || MANDATORY_DEPT_PERMISSIONS}
        />
      ) : (
        <PermissionMatrix
          catalog={catalog}
          selected={headPerms}
          onChange={onChangeHead}
          mode="head_base"
          allowedScope={ceilingPerms}
          hideAdminOnly
        />
      )}
    </div>
  );
}
