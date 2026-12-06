import { useState } from 'react';
import { ShieldAlert, RefreshCw, LogOut, Building2, Mail, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '../../../shared/hooks/usePermission';
import { getFirstAllowedAdminRoute } from '../../../shared/constants/routePermissions';
import { StatusBadge } from '../../../shared/components';

export default function NoPermission() {
  const { user, refreshAuth, logout, isAdmin } = usePermission();
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await refreshAuth({ silent: false });
      const perms = Array.isArray(fresh?.permissions) ? fresh.permissions : [];
      if (fresh?.role?.code === 'admin' || perms.length > 0) {
        const nextRoute = getFirstAllowedAdminRoute(
          (req) => {
            if (fresh?.role?.code === 'admin') return true;
            return Array.isArray(req) ? req.some((p) => perms.includes(p)) : perms.includes(req);
          },
          fresh?.role?.code === 'admin',
        );
        navigate(nextRoute, { replace: true });
      }
    } finally {
      setRefreshing(false);
    }
  };

  const dept = user?.department;
  const head = dept?.head;
  const positionLabel =
    user?.position === 'HEAD'
      ? 'Trưởng phòng'
      : user?.position === 'MEMBER'
        ? 'Nhân viên'
        : 'Chưa gán chức vụ';

  return (
    <div className="admin-status-card" style={{ maxWidth: '580px' }}>
      <div className="admin-row-gap-md" style={{ alignItems: 'flex-start', marginBottom: '18px' }}>
        <div className="admin-status-icon admin-status-icon--warning">
          <ShieldAlert size={28} />
        </div>
        <div>
          <h2 className="admin-panel-title" style={{ fontSize: '1.25rem' }}>
            Tài khoản chưa được cấp quyền nghiệp vụ
          </h2>
          <p className="admin-cell-sub" style={{ margin: '4px 0 0' }}>
            Nhân viên mới gia nhập phòng ban sẽ chưa có quyền cho tới khi Trưởng phòng hoặc Quản trị
            viên phân công.
          </p>
        </div>
      </div>

      <div
        className="admin-subcard admin-subcard--muted admin-stack-sm"
        style={{ padding: '16px 18px', marginBottom: '22px', fontSize: '0.875rem' }}
      >
        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <Building2 size={16} className="admin-text-primary" />
          <strong>Phòng ban:</strong>
          <span>{dept ? `${dept.name} (${dept.code})` : 'Chưa gán phòng ban'}</span>
          {dept && dept.is_active === false && (
            <StatusBadge tone="danger" label="Phòng đang tạm ngưng" />
          )}
        </div>
        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <UserCheck size={16} className="admin-text-success" />
          <strong>Chức vụ:</strong>
          <span>{isAdmin ? 'Quản trị viên' : positionLabel}</span>
        </div>
        <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          <Mail size={16} className="admin-text-primary" />
          <strong>Trưởng phòng phụ trách:</strong>
          <span>
            {head
              ? `${head.full_name} (${head.email})`
              : 'Phòng chưa có Trưởng phòng — vui lòng liên hệ Quản trị viên'}
          </span>
        </div>
      </div>

      <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? 'spinning' : ''} />
          <span>{refreshing ? 'Đang kiểm tra...' : 'Làm mới quyền'}</span>
        </button>
        <button type="button" className="btn btn-outline-danger" onClick={logout}>
          <LogOut size={16} />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}
