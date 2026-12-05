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
    <div style={{ maxWidth: '520px', margin: '56px auto', background: '#fff', borderRadius: '14px', padding: '32px', textAlign: 'center', boxShadow: '0 6px 24px rgba(15, 23, 42, 0.08)', border: '1px solid #fecaca' }}>
      <div style={{ width: 64, height: 64, margin: '0 auto 16px', borderRadius: '50%', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ShieldOff size={32} />
      </div>
      <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>403 — Không đủ quyền truy cập</h1>
      <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '18px' }}>
        Tài khoản của bạn hiện không có quyền truy cập chức năng này.
      </p>

      {required.length > 0 && (
        <div style={{ background: '#f8fafc', borderRadius: '8px', padding: '12px', marginBottom: '22px', border: '1px solid #e2e8f0', textAlign: 'left' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>Mã quyền yêu cầu (chỉ cần 1 trong các mã):</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {required.map((code) => (
              <span key={code} style={{ background: '#e2e8f0', color: '#0f172a', padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontFamily: 'monospace' }}>
                {code}
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleGoBack}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 20px',
          borderRadius: '8px',
          background: '#2563eb',
          color: '#fff',
          fontWeight: 600,
          fontSize: '14px',
        }}
      >
        <ArrowLeft size={16} />
        Quay về trang được phép
      </button>
    </div>
  );
}
