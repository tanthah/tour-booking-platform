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
import { parseAdminError, getErrorMessage } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import {
  AdminPageHeader,
  AdminSummaryCards,
  Can,
  EmptyState,
  ErrorState,
  GlobalAlert,
  LoadingState,
  ReasonDialog,
  StatusBadge,
} from '../../../shared/components';

const GENDER_LABELS = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

const STATUS_BADGE_MAP = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  PENDING_VERIFICATION: { label: 'Chờ xác thực', tone: 'warning' },
  LOCKED: { label: 'Bị khóa', tone: 'danger' },
  INACTIVE: { label: 'Ngừng hoạt động', tone: 'neutral' },
};

/**
 * CustomerDetailPage — Thông tin hồ sơ, thống kê & lịch sử đặt tour/thanh toán của khách hàng.
 */
export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLockDialog, setShowLockDialog] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const fetchDetail = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await customersApi.getCustomerDetail(id);
        if (!active) return;
        setCustomer(res?.data || null);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(parseAdminError(err, 'Không thể tải thông tin chi tiết khách hàng'));
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, refreshTick]);

  const handleConfirmToggleLock = async (reason) => {
    if (!customer) return;
    const nextStatus = customer.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      setUpdatingStatus(true);
      await customersApi.changeCustomerStatus(customer._id, { status: nextStatus, reason });
      showSuccess(
        nextStatus === 'LOCKED'
          ? `Đã khóa tài khoản khách hàng "${customer.full_name}".`
          : `Đã mở khóa tài khoản khách hàng "${customer.full_name}".`
      );
      setShowLockDialog(false);
      fetchDetail();
    } catch (err) {
      showError(getErrorMessage(err, 'Không thể cập nhật trạng thái khách hàng'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const isLocking = customer?.status === 'ACTIVE';

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <UserIcon size={22} className="admin-text-primary" aria-hidden="true" />
            <span>Chi tiết Khách hàng</span>
          </span>
        }
        subtitle={
          customer ? `${customer.full_name} — ${customer.email}` : 'Hồ sơ và lịch sử giao dịch'
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/customers')}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Quay lại danh sách</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchDetail}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            {customer && (
              <Can perform="user.manage">
                <button
                  type="button"
                  className={`btn ${isLocking ? 'btn-danger' : 'btn-primary'}`}
                  onClick={() => setShowLockDialog(true)}
                  disabled={updatingStatus}
                >
                  {isLocking ? (
                    <Lock size={15} aria-hidden="true" />
                  ) : (
                    <Unlock size={15} aria-hidden="true" />
                  )}
                  <span>{isLocking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}</span>
                </button>
              </Can>
            )}
          </>
        }
      />

      {error && customer && (
        <GlobalAlert
          variant="danger"
          title={error.title}
          message={error.message}
          onRetry={fetchDetail}
        />
      )}

      {loading && !customer ? (
        <div className="card">
          <LoadingState message="Đang tải thông tin khách hàng..." />
        </div>
      ) : error && !customer ? (
        <div className="card">
          <ErrorState error={error} onRetry={fetchDetail} />
        </div>
      ) : !customer ? (
        <div className="card">
          <EmptyState title="Không tìm thấy khách hàng." />
        </div>
      ) : (
        <div className="admin-stack-md">
          <AdminSummaryCards
            className="mb-0"
            columns={3}
            ariaLabel="Thống kê giao dịch khách hàng"
            items={[
              {
                key: 'orders',
                label: 'Tổng đơn đặt tour',
                value: customer.stats?.total_orders ?? customer.orders?.length ?? 0,
                icon: Package,
                tone: 'primary',
              },
              {
                key: 'payments',
                label: 'Giao dịch thanh toán',
                value: customer.stats?.total_payments ?? customer.payments?.length ?? 0,
                icon: CreditCard,
                tone: 'info',
              },
              {
                key: 'spent',
                label: 'Tổng chi tiêu',
                value: `${(customer.stats?.total_spent || 0).toLocaleString('vi-VN')} đ`,
                icon: Wallet,
                tone: 'accent',
              },
            ]}
          />

          <div className="card">
            <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
              {customer.avatar_url ? (
                <img
                  src={customer.avatar_url}
                  alt={customer.full_name}
                  className="rounded-circle object-fit-cover"
                  style={{ width: 64, height: 64 }}
                />
              ) : (
                <div className="admin-stat-card-icon admin-stat-card-icon--primary rounded-circle" style={{ width: 64, height: 64 }}>
                  <UserIcon size={28} aria-hidden="true" />
                </div>
              )}
              <div>
                <div className="admin-row-gap-sm flex-wrap">
                  <h3 className="admin-panel-title">{customer.full_name}</h3>
                  <StatusBadge status={customer.status} statusMap={STATUS_BADGE_MAP} />
                </div>
                <div className="admin-cell-sub mt-1">{customer.email}</div>
              </div>
            </div>

            <div className="admin-estimate-box mb-0">
              <div className="admin-estimate-grid mt-0">
                <div>
                  <strong>Số điện thoại:</strong> {customer.phone || '-'}
                </div>
                <div>
                  <strong>Giới tính:</strong> {GENDER_LABELS[customer.gender] || '-'}
                </div>
                <div>
                  <strong>Ngày sinh:</strong>{' '}
                  {customer.date_of_birth
                    ? new Date(customer.date_of_birth).toLocaleDateString('vi-VN')
                    : '-'}
                </div>
                <div>
                  <strong>CCCD / Hộ chiếu:</strong> {customer.id_number || '-'}
                </div>
                <div>
                  <strong>Ngày đăng ký:</strong>{' '}
                  {customer.created_at
                    ? new Date(customer.created_at).toLocaleString('vi-VN')
                    : '-'}
                </div>
                <div>
                  <strong>Địa chỉ:</strong> {customer.address || '-'}
                </div>
              </div>
            </div>
          </div>

          <BookingHistory orders={customer.orders || []} payments={customer.payments || []} />
        </div>
      )}

      <ReasonDialog
        show={showLockDialog}
        title={isLocking ? 'Khóa tài khoản khách hàng' : 'Mở khóa tài khoản khách hàng'}
        description={
          customer
            ? `${isLocking ? 'Tạm khóa' : 'Mở khóa'} tài khoản khách hàng ${customer.full_name} (${customer.email}).`
            : ''
        }
        label="Lý do (tùy chọn)"
        placeholder="Nhập lý do (không bắt buộc)..."
        required={false}
        minLength={0}
        confirmText={isLocking ? 'Khóa tài khoản' : 'Mở khóa'}
        variant={isLocking ? 'danger' : 'primary'}
        loading={updatingStatus}
        onClose={() => setShowLockDialog(false)}
        onConfirm={handleConfirmToggleLock}
      />
    </div>
  );
}
