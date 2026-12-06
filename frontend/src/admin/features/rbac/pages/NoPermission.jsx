import { useState } from 'react';
import { ShieldAlert, RefreshCw, LogOut, Building2, Mail, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '../../../shared/hooks/usePermission';
import { getFirstAllowedAdminRoute } from '../../../shared/constants/routePermissions';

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
          fresh?.role?.code === 'admin'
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
    user?.position === 'HEAD' ? 'Trưởng phòng' : user?.position === 'MEMBER' ? 'Nhân viên' : 'Chưa gán chức vụ';

  return (
    <div style={{ maxWidth: '580px', margin: '48px auto', background: '#fff', borderRadius: '14px', padding: '32px', boxShadow: '0 6px 24px rgba(15, 23, 42, 0.08)', border: '1px solid #e2e8f0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
        <div style={{ width: 52, height: 52, borderRadius: '12px', background: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ShieldAlert size={28} />
        </div>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Tài khoản chưa được cấp quyền nghiệp vụ
          </h2>
          <p style={{ color: '#64748b', fontSize: '14px', margin: '4px 0 0' }}>
            Nhân viên mới gia nhập phòng ban sẽ chưa có quyền cho tới khi Trưởng phòng hoặc Quản trị viên phân công.
          </p>
        </div>
      </div>

      <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '16px 20px', border: '1px solid #e2e8f0', marginBottom: '22px', display: 'grid', gap: '10px', fontSize: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building2 size={16} color="#3b82f6" />
          <strong>Phòng ban:</strong>
          <span>{dept ? `${dept.name} (${dept.code})` : 'Chưa gán phòng ban'}</span>
          {dept && dept.is_active === false && (
            <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>
              Phòng đang tạm ngưng
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UserCheck size={16} color="#10b981" />
          <strong>Chức vụ:</strong>
          <span>{isAdmin ? 'Quản trị viên' : positionLabel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Mail size={16} color="#6366f1" />
          <strong>Trưởng phòng phụ trách:</strong>
          <span>
            {head ? `${head.full_name} (${head.email})` : 'Phòng chưa có Trưởng phòng — vui lòng liên hệ Quản trị viên'}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            background: '#2563eb',
            color: '#fff',
            fontWeight: 600,
            fontSize: '14px',
          }}
        >
          <RefreshCw size={16} />
          {refreshing ? 'Đang kiểm tra...' : 'Làm mới quyền'}
        </button>
        <button
          type="button"
          onClick={logout}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px',
            background: '#fee2e2',
            color: '#b91c1c',
            fontWeight: 600,
            fontSize: '14px',
          }}
        >
          <LogOut size={16} />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
