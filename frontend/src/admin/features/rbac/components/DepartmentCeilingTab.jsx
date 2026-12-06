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
    <div className="card">
      <div className="admin-panel-header">
        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${permSubTab === 'ceiling' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPermSubTab('ceiling')}
          >
            Trần quyền phòng ({ceilingPerms.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${permSubTab === 'head_base' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPermSubTab('head_base')}
          >
            Quyền nền Trưởng phòng ({headPerms.filter((p) => ceilingPerms.includes(p)).length})
          </button>
        </div>

        <Can perform={PERMISSIONS.DEPARTMENT_MANAGE}>
          <button
            type="button"
            className="btn btn-success btn-sm"
            disabled={saving}
            onClick={onSave}
          >
            <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu cấu hình quyền'}
          </button>
        </Can>
      </div>

      <div
        className="admin-subcard admin-subcard--muted admin-cell-sub"
        style={{ marginBottom: '14px' }}
      >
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
