import { usePermission } from '../shared/hooks/usePermission';
import NoPermission from '../modules/authorization/pages/NoPermission';
import Forbidden from '../modules/authorization/pages/Forbidden';

/**
 * PermissionRoute bảo vệ từng route quản trị (FR-UI-02, FR-UI-05, TC-01, TC-19)
 * Không mount component trang nếu thiếu quyền => không phát sinh request API trái phép.
 */
export default function PermissionRoute({ required, children }) {
  const { loading, isAdmin, permissions, hasPerm } = usePermission();

  if (loading) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>
        Đang tải quyền truy cập...
      </div>
    );
  }

  if (!isAdmin && permissions.length === 0) {
    return <NoPermission />;
  }

  if (required && !hasPerm(required)) {
    const requiredList = Array.isArray(required) ? required : [required];
    return <Forbidden required={requiredList} />;
  }

  return children;
}
