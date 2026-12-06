import { ShieldOff, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '../../../shared/hooks/usePermission';
import { getFirstAllowedAdminRoute } from '../../../shared/constants/routePermissions';

export default function Forbidden({ required = [] }) {
  const { hasPerm, isAdmin } = usePermission();
  const navigate = useNavigate();

  const handleGoBack = () => {
    const target = getFirstAllowedAdminRoute(hasPerm, isAdmin);
    navigate(target, { replace: true });
  };

  return (
    <div className="admin-status-card admin-status-card--danger">
      <div
        className="admin-status-icon admin-status-icon--danger"
        style={{ width: '64px', height: '64px', marginBottom: '16px' }}
      >
        <ShieldOff size={32} />
      </div>
      <h1 className="admin-panel-title" style={{ fontSize: '1.5rem', marginBottom: '8px' }}>
        403 — Không đủ quyền truy cập
      </h1>
      <p className="admin-cell-sub" style={{ marginBottom: '18px' }}>
        Tài khoản của bạn hiện không có quyền truy cập chức năng này.
      </p>

      {required.length > 0 && (
        <div
          className="admin-subcard admin-subcard--muted"
          style={{ marginBottom: '22px', textAlign: 'left' }}
        >
          <div className="admin-cell-strong" style={{ fontSize: '0.75rem', marginBottom: '8px' }}>
            Mã quyền yêu cầu (chỉ cần 1 trong các mã):
          </div>
          <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap', gap: '6px' }}>
            {required.map((code) => (
              <span key={code} className="admin-code-pill admin-code-pill--neutral">
                {code}
              </span>
            ))}
          </div>
        </div>
      )}

      <button type="button" className="btn btn-primary" onClick={handleGoBack}>
        <ArrowLeft size={16} />
        <span>Quay về trang được phép</span>
      </button>
    </div>
  );
}
