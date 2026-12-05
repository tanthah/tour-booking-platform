import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  User as UserIcon,
  Lock,
  Unlock,
  RefreshCw,
  Package,
  CreditCard,
  Wallet,
} from 'lucide-react';
import customersApi from '../api/customers.api';
import BookingHistory from '../components/BookingHistory';
import { AdminPageHeader } from '../../../shared/components';
import Can from '../../../shared/components/Can';

const GENDER_LABELS = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

const STATUS_BADGE_MAP = {
  ACTIVE: { label: 'Hoạt động', bg: '#dcfce7', color: '#166534' },
  PENDING_VERIFICATION: { label: 'Chờ xác thực', bg: '#fef3c7', color: '#92400e' },
  LOCKED: { label: 'Bị khóa', bg: '#fee2e2', color: '#991b1b' },
  INACTIVE: { label: 'Ngừng hoạt động', bg: '#f1f5f9', color: '#475569' },
};

/**
 * Trang chi tiết Khách hàng (II.4 #5): Thông tin hồ sơ + Thống kê + Lịch sử đặt tour & thanh toán
 */
export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  const fetchDetail = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    customersApi
      .getCustomerDetail(id)
      .then((res) => {
        if (!active) return;
        setCustomer(res?.data || null);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Không thể tải thông tin chi tiết khách hàng');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, refreshTick]);

  const handleToggleLock = async () => {
    if (!customer) return;
    const nextStatus = customer.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    const reason = window.prompt(
      nextStatus === 'LOCKED'
        ? `Nhập lý do khóa tài khoản khách hàng ${customer.full_name}:`
        : `Nhập lý do mở khóa tài khoản ${customer.full_name}:`,
      ''
    );
    if (reason === null) return;
    try {
      setUpdatingStatus(true);
      await customersApi.changeCustomerStatus(customer._id, { status: nextStatus, reason });
      await fetchDetail();
    } catch (err) {
      window.alert(err?.message || 'Không thể cập nhật trạng thái khách hàng');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const statusMeta = STATUS_BADGE_MAP[customer?.status] || {
    label: customer?.status || '-',
    bg: '#f1f5f9',
    color: '#475569',
  };

  return (
    <div>
      <AdminPageHeader
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <UserIcon size={22} color="var(--primary-color)" />
            Chi tiết Khách hàng
          </span>
        }
        subtitle={customer ? `${customer.full_name} — ${customer.email}` : 'Hồ sơ và lịch sử giao dịch'}
        actions={
          <div style={{ display: 'inline-flex', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/customers')}
            >
              <ArrowLeft size={16} /> Quay lại danh sách
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchDetail}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
            {customer && (
              <Can perform="user.manage">
                <button
                  type="button"
                  onClick={handleToggleLock}
                  disabled={updatingStatus}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '13.5px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: customer.status === 'ACTIVE' ? '#fee2e2' : '#dcfce7',
                    color: customer.status === 'ACTIVE' ? '#dc2626' : '#15803d',
                  }}
                >
                  {customer.status === 'ACTIVE' ? <Lock size={15} /> : <Unlock size={15} />}
                  {customer.status === 'ACTIVE' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                </button>
              </Can>
            )}
          </div>
        }
      />

      {error && (
        <div
          style={{
            background: '#fef2f2',
            color: '#b91c1c',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          Đang tải thông tin khách hàng...
        </div>
      ) : !customer ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          Không tìm thấy khách hàng.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '20px' }}>
          {/* Thẻ thống kê tóm tắt */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
            }}
          >
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                <Package size={16} color="#2563eb" /> Tổng đơn đặt tour
              </div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px' }}>
                {customer.stats?.total_orders ?? customer.orders?.length ?? 0}
              </div>
            </div>

            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                <CreditCard size={16} color="#0891b2" /> Giao dịch thanh toán
              </div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', marginTop: '6px' }}>
                {customer.stats?.total_payments ?? customer.payments?.length ?? 0}
              </div>
            </div>

            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                <Wallet size={16} color="#ea580c" /> Tổng chi tiêu
              </div>
              <div style={{ fontSize: '24px', fontWeight: 700, color: '#ea580c', marginTop: '6px' }}>
                {(customer.stats?.total_spent || 0).toLocaleString('vi-VN')}đ
              </div>
            </div>
          </div>

          {/* Thông tin hồ sơ chi tiết */}
          <div
            style={{
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px' }}>
              {customer.avatar_url ? (
                <img
                  src={customer.avatar_url}
                  alt={customer.full_name}
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: '#eff6ff',
                    color: '#2563eb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <UserIcon size={28} />
                </div>
              )}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>{customer.full_name}</h3>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 600,
                      background: statusMeta.bg,
                      color: statusMeta.color,
                    }}
                  >
                    {statusMeta.label}
                  </span>
                </div>
                <div style={{ fontSize: '13.5px', color: '#64748b', marginTop: '4px' }}>{customer.email}</div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '12px',
                fontSize: '13.5px',
                background: '#f8fafc',
                padding: '14px',
                borderRadius: '8px',
              }}
            >
              <div>
                <strong>Số điện thoại:</strong> {customer.phone || '-'}
              </div>
              <div>
                <strong>Giới tính:</strong> {GENDER_LABELS[customer.gender] || '-'}
              </div>
              <div>
                <strong>Ngày sinh:</strong>{' '}
                {customer.date_of_birth ? new Date(customer.date_of_birth).toLocaleDateString('vi-VN') : '-'}
              </div>
              <div>
                <strong>CCCD / Hộ chiếu:</strong> {customer.id_number || '-'}
              </div>
              <div>
                <strong>Ngày đăng ký:</strong>{' '}
                {customer.created_at ? new Date(customer.created_at).toLocaleString('vi-VN') : '-'}
              </div>
              <div>
                <strong>Địa chỉ:</strong> {customer.address || '-'}
              </div>
            </div>
          </div>

          {/* Lịch sử đặt tour & Lịch sử thanh toán */}
          <BookingHistory orders={customer.orders || []} payments={customer.payments || []} />
        </div>
      )}
    </div>
  );
}
