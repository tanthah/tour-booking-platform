import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  MessageSquare,
  Clock,
  RefreshCw,
  Users,
  CreditCard,
} from 'lucide-react';
import adminOrdersApi from '../api/orders.api';
import {
  ORDER_STATUS_MAP,
  PAYMENT_STATUS_MAP,
  REFUND_STATUS_MAP,
} from '../constants/ordersConstants';
import {
  AdminPageHeader,
  StatusBadge,
  LoadingState,
  ErrorState,
  EmptyState,
  ConfirmDialog,
  PromptDialog,
  ReasonDialog,
} from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

/**
 * OrderDetailPage (Admin) — Trang chi tiết đơn đặt tour toàn diện cho quản trị viên (II.4 #2)
 */
export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [order, setOrder] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [updating, setUpdating] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  const [confirmState, setConfirmState] = useState(null);
  const [reasonState, setReasonState] = useState(null);
  const [promptState, setPromptState] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadOrderData() {
      try {
        setLoading(true);
        setError('');
        const [orderRes, refRes, logRes] = await Promise.all([
          adminOrdersApi.getOrderDetail(id),
          adminOrdersApi.getOrderRefunds(id).catch(() => ({ data: [] })),
          adminOrdersApi.getOrderLogs(id).catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        setOrder(orderRes?.data || null);
        setRefunds(refRes?.data || []);
        setLogs(logRes?.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải chi tiết đơn hàng').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrderData();
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const runAction = async (fn, { successMsg, fallbackErr }) => {
    try {
      setUpdating(true);
      await fn();
      showSuccess(successMsg);
      setConfirmState(null);
      setReasonState(null);
      setPromptState(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, fallbackErr).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateStatus = (statusData) => {
    const label =
      statusData.payment_status === 'PAID'
        ? 'xác nhận đơn hàng đã thanh toán đủ 100%'
        : statusData.order_status === 'COMPLETED'
          ? 'đánh dấu đơn hàng đã hoàn thành'
          : 'cập nhật trạng thái đơn hàng này';
    setConfirmState({
      title: 'Cập nhật trạng thái đơn hàng',
      message: `Bạn có chắc chắn muốn ${label}?`,
      confirmText: 'Xác nhận',
      variant: 'primary',
      onConfirm: () =>
        runAction(() => adminOrdersApi.updateOrderStatus(id, statusData), {
          successMsg: 'Cập nhật trạng thái thành công!',
          fallbackErr: 'Không thể cập nhật trạng thái',
        }),
    });
  };

  const handleConfirmDeposit = () => {
    setConfirmState({
      title: 'Xác nhận đặt cọc 30%',
      message: 'Xác nhận đã nhận tiền đặt cọc 30% cho đơn này?',
      confirmText: 'Xác nhận cọc',
      variant: 'primary',
      onConfirm: () =>
        runAction(() => adminOrdersApi.confirmDeposit(id), {
          successMsg: 'Đã xác nhận đặt cọc 30% thành công!',
          fallbackErr: 'Lỗi khi xác nhận đặt cọc',
        }),
    });
  };

  const handleCompanyCancel = () => {
    setReasonState({
      title: 'Công ty hủy tour (Hoàn 100%)',
      description: 'Hủy tour và tự động tạo yêu cầu hoàn tiền 100% cho khách hàng.',
      label: 'Lý do công ty hủy tour',
      defaultValue: 'Công ty thông báo hủy tour',
      confirmText: 'Xác nhận hủy tour',
      variant: 'danger',
      onConfirm: (reason) =>
        runAction(() => adminOrdersApi.companyCancel(id, { cancel_reason: reason }), {
          successMsg: 'Đã hủy tour và tạo yêu cầu hoàn tiền 100% thành công!',
          fallbackErr: 'Lỗi khi hủy tour',
        }),
    });
  };

  const handleResolve = (action) => {
    if (action === 'EXTEND') {
      setPromptState({
        title: 'Gia hạn thanh toán',
        description: 'Chọn hạn thanh toán mới cho đơn quá hạn.',
        label: 'Hạn thanh toán mới',
        inputType: 'date',
        defaultValue: '',
        required: true,
        confirmText: 'Lưu gia hạn',
        variant: 'primary',
        onConfirm: (newDeadline) =>
          runAction(
            () =>
              adminOrdersApi.resolveOverdue(id, {
                action: 'EXTEND',
                new_deadline: newDeadline,
              }),
            {
              successMsg: 'Xử lý đơn quá hạn thành công!',
              fallbackErr: 'Lỗi khi xử lý đơn quá hạn',
            },
          ),
      });
    } else if (action === 'CONFIRM_PAID') {
      setConfirmState({
        title: 'Xác nhận đã thu đủ',
        message: 'Xác nhận khách hàng đã thanh toán đủ cho đơn quá hạn này?',
        confirmText: 'Xác nhận đủ',
        variant: 'primary',
        onConfirm: () =>
          runAction(() => adminOrdersApi.resolveOverdue(id, { action: 'CONFIRM_PAID' }), {
            successMsg: 'Xử lý đơn quá hạn thành công!',
            fallbackErr: 'Lỗi khi xử lý đơn quá hạn',
          }),
      });
    } else if (action === 'CANCEL') {
      setReasonState({
        title: 'Hủy đơn quá hạn',
        label: 'Lý do hủy đơn quá hạn',
        defaultValue: 'Quá hạn thanh toán',
        confirmText: 'Hủy đơn',
        variant: 'danger',
        onConfirm: (reason) =>
          runAction(
            () =>
              adminOrdersApi.resolveOverdue(id, {
                action: 'CANCEL',
                cancel_reason: reason,
              }),
            {
              successMsg: 'Đã hủy đơn quá hạn thành công!',
              fallbackErr: 'Lỗi khi xử lý đơn quá hạn',
            },
          ),
      });
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      setUpdating(true);
      await adminOrdersApi.addOrderNote(id, { content: noteContent.trim() });
      setNoteContent('');
      showSuccess('Đã lưu ghi chú nội bộ');
      setReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi thêm ghi chú nội bộ').message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading && !order) {
    return <LoadingState message="Đang tải chi tiết đơn hàng..." />;
  }

  if (error || !order) {
    return (
      <div>
        <AdminPageHeader
          title="Chi tiết đơn hàng"
          actions={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/orders')}
            >
              <ArrowLeft size={16} /> Quay lại danh sách
            </button>
          }
        />
        <ErrorState
          title="Không thể tải chi tiết đơn hàng"
          message={error || 'Không tìm thấy đơn hàng'}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        title={
          <span>
            Đơn hàng <span className="admin-text-primary">{order.order_code}</span>
          </span>
        }
        subtitle={
          <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginTop: '4px' }}>
            <span>Ngày tạo: {new Date(order.created_at).toLocaleString('vi-VN')}</span>
            <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />
            <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
          </span>
        }
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/admin/orders')}
            >
              <ArrowLeft size={16} /> Danh sách đơn
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={15} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
          </>
        }
      />

      <div className="admin-grid-detail">
        {/* Cột trái: Tour, Hành khách, Nhật ký & Ghi chú nội bộ */}
        <div className="admin-stack-md">
          <div className="card">
            <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
              Thông tin Tour đã đặt ({order.items?.length || 0})
            </h4>
            <div className="admin-stack-sm">
              {order.items?.map((it) => (
                <div
                  key={it._id}
                  className="admin-subcard admin-subcard--muted admin-row-gap-md"
                  style={{ flexWrap: 'wrap' }}
                >
                  {it.main_image && (
                    <img
                      src={it.main_image}
                      alt={it.tour_name}
                      style={{
                        width: '96px',
                        height: '68px',
                        objectFit: 'cover',
                        borderRadius: 'var(--admin-radius-md)',
                      }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: '180px' }}>
                    <div className="admin-cell-strong">{it.tour_name}</div>
                    <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                      Mã tour: <code className="admin-code-text">{it.tour_code || 'N/A'}</code> •
                      Khởi hành:{' '}
                      {it.departure_date
                        ? new Date(it.departure_date).toLocaleDateString('vi-VN')
                        : 'Chưa chọn'}
                    </div>
                    <div className="admin-cell-sub" style={{ marginTop: '4px' }}>
                      {it.quantity_adult} người lớn
                      {it.quantity_child > 0 ? `, ${it.quantity_child} trẻ em` : ''}
                      {it.quantity_baby > 0 ? `, ${it.quantity_baby} em bé` : ''} (Tổng:{' '}
                      {it.quantity} khách)
                    </div>
                  </div>
                  <div
                    className="admin-cell-strong admin-text-primary"
                    style={{ fontSize: '0.95rem' }}
                  >
                    {(it.subtotal || 0).toLocaleString('vi-VN')} đ
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
              <Users size={16} /> Danh sách hành khách ({order.booking_customers?.length || 0})
            </h4>
            {(order.booking_customers || []).length === 0 ? (
              <EmptyState compact title="Chưa có thông tin hành khách." />
            ) : (
              <div className="table-responsive">
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Họ tên</th>
                      <th>SĐT</th>
                      <th>Giới tính</th>
                      <th>Ngày sinh</th>
                      <th>CCCD/CMND</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(order.booking_customers || []).map((c, idx) => (
                      <tr key={c._id || idx}>
                        <td>{idx + 1}</td>
                        <td className="admin-cell-strong">{c.full_name}</td>
                        <td>{c.phone}</td>
                        <td>
                          {c.gender === 'MALE' ? 'Nam' : c.gender === 'FEMALE' ? 'Nữ' : 'Khác'}
                        </td>
                        <td>
                          {c.date_of_birth
                            ? new Date(c.date_of_birth).toLocaleDateString('vi-VN')
                            : '-'}
                        </td>
                        <td className="admin-mono">{c.id_number || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h4 className="admin-card-title" style={{ marginBottom: '14px' }}>
              Nhật ký xử lý &amp; Ghi chú nội bộ ({logs.length})
            </h4>
            <Can perform={PERMISSIONS.BOOKING_MANAGE}>
              <form
                onSubmit={handleAddNote}
                className="admin-row-gap-sm"
                style={{ marginBottom: '14px' }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Thêm ghi chú nội bộ (ẩn với khách hàng)..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={updating || !noteContent.trim()}
                >
                  <MessageSquare size={14} /> Lưu
                </button>
              </form>
            </Can>

            {logs.length === 0 ? (
              <EmptyState compact title="Chưa có nhật ký nào." />
            ) : (
              <div className="admin-stack-sm">
                {logs.map((l) => (
                  <div
                    key={l._id}
                    style={{
                      borderBottom: '1px solid var(--admin-border-subtle)',
                      paddingBottom: '10px',
                      fontSize: '0.85rem',
                    }}
                  >
                    <div className="admin-kv-row admin-cell-sub" style={{ marginBottom: '4px' }}>
                      <span className="admin-row-gap-sm" style={{ gap: '6px', flexWrap: 'wrap' }}>
                        <strong>{l.action}</strong>
                        {l.action === 'STAFF_NOTE' && <StatusBadge tone="warning" label="Nội bộ" />}
                        <span>
                          {l.performed_by?.full_name
                            ? `• ${l.performed_by.full_name}`
                            : '• Hệ thống'}
                        </span>
                      </span>
                      <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                        <Clock size={12} /> {new Date(l.created_at).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div>{l.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Khách đặt, Tài chính, Hành động, Hoàn tiền */}
        <div className="admin-stack-md">
          <div className="card" style={{ fontSize: '0.875rem' }}>
            <h4 className="admin-card-title" style={{ marginBottom: '12px' }}>
              Người đặt đơn
            </h4>
            <div className="admin-stack-sm" style={{ gap: '6px' }}>
              <div>
                Họ tên: <strong>{order.customer_info?.full_name}</strong>
              </div>
              <div>
                SĐT: <strong>{order.customer_info?.phone}</strong>
              </div>
              {order.customer_info?.email && (
                <div>
                  Email: <strong>{order.customer_info.email}</strong>
                </div>
              )}
              {order.customer_info?.note && (
                <div className="admin-text-muted">Ghi chú: {order.customer_info.note}</div>
              )}
            </div>
          </div>

          <div className="card" style={{ fontSize: '0.875rem' }}>
            <h4 className="admin-card-title" style={{ marginBottom: '12px' }}>
              <CreditCard size={16} /> Thanh toán &amp; Xử lý
            </h4>
            <div className="admin-kv-row">
              <span>Hình thức:</span>
              <strong>
                {order.payment_type === 'DEPOSIT_30' ? 'Đặt cọc 30%' : 'Thanh toán 100%'} (
                {order.payment_method})
              </strong>
            </div>
            {order.coupon_code && (
              <div className="admin-kv-row admin-text-success">
                <span>Mã giảm giá ({order.coupon_code}):</span>
                <strong>-{(order.discount_amount || 0).toLocaleString('vi-VN')} đ</strong>
              </div>
            )}
            <div className="admin-kv-row">
              <span>Tổng cộng:</span>
              <strong style={{ fontSize: '1rem' }}>
                {(order.total_amount || 0).toLocaleString('vi-VN')} đ
              </strong>
            </div>
            <div className="admin-kv-row admin-text-success">
              <span>Đã thanh toán:</span>
              <strong>{(order.paid_amount || 0).toLocaleString('vi-VN')} đ</strong>
            </div>
            <div className="admin-kv-row admin-text-danger" style={{ marginBottom: '12px' }}>
              <span>Số dư còn lại:</span>
              <strong>{(order.remaining_amount || 0).toLocaleString('vi-VN')} đ</strong>
            </div>

            {order.payment_deadline && (
              <div className="admin-info-box" style={{ marginBottom: '12px' }}>
                Hạn thanh toán phần còn lại:{' '}
                <strong>{new Date(order.payment_deadline).toLocaleDateString('vi-VN')}</strong>
              </div>
            )}

            <div className="admin-stack-sm">
              <Can perform={PERMISSIONS.BOOKING_MANAGE}>
                {order.order_status === 'PENDING_PAYMENT' && (
                  <>
                    <button
                      type="button"
                      className="btn btn-warning btn-sm"
                      disabled={updating}
                      onClick={handleConfirmDeposit}
                    >
                      Xác nhận cọc 30%
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={updating}
                      onClick={() => handleUpdateStatus({ payment_status: 'PAID' })}
                    >
                      <CheckCircle size={14} /> Xác nhận đủ 100%
                    </button>
                  </>
                )}
                {order.order_status === 'DEPOSIT_CONFIRMED' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={updating}
                    onClick={() => handleUpdateStatus({ payment_status: 'PAID' })}
                  >
                    <CheckCircle size={14} /> Xác nhận đủ 100%
                  </button>
                )}
                {order.order_status === 'CONFIRMED' && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={updating}
                    onClick={() => handleUpdateStatus({ order_status: 'COMPLETED' })}
                  >
                    Đánh dấu hoàn thành
                  </button>
                )}
              </Can>

              <Can perform={[PERMISSIONS.BOOKING_MANAGE, PERMISSIONS.BOOKING_CANCEL_REVIEW]}>
                {order.order_status === 'AWAITING_STAFF' && (
                  <div
                    className="admin-danger-callout admin-stack-sm"
                    style={{ marginBottom: 0, gap: '6px' }}
                  >
                    <div className="admin-price-danger" style={{ fontSize: '0.8125rem' }}>
                      Đơn quá hạn — Chờ xử lý
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={updating}
                      onClick={() => handleResolve('EXTEND')}
                    >
                      Gia hạn thanh toán
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      disabled={updating}
                      onClick={() => handleResolve('CONFIRM_PAID')}
                    >
                      Xác nhận đã thu đủ
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={updating}
                      onClick={() => handleResolve('CANCEL')}
                    >
                      Hủy đơn quá hạn
                    </button>
                  </div>
                )}
              </Can>

              <Can perform={PERMISSIONS.REFUND_APPROVE}>
                {['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED', 'CONFIRMED'].includes(
                  order.order_status,
                ) && (
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    disabled={updating}
                    onClick={handleCompanyCancel}
                  >
                    Công ty hủy tour (Hoàn 100%)
                  </button>
                )}
              </Can>
            </div>
          </div>

          {refunds.length > 0 && (
            <div className="card" style={{ fontSize: '0.85rem' }}>
              <h4 className="admin-card-title" style={{ marginBottom: '10px' }}>
                Yêu cầu hoàn tiền ({refunds.length})
              </h4>
              <div className="admin-stack-sm">
                {refunds.map((rf) => (
                  <div key={rf._id} className="admin-subcard">
                    <div className="admin-kv-row" style={{ marginBottom: '4px' }}>
                      <strong>{(rf.refund_amount || 0).toLocaleString('vi-VN')} đ</strong>
                      <StatusBadge status={rf.status} statusMap={REFUND_STATUS_MAP} />
                    </div>
                    <div className="admin-cell-sub">
                      {rf.refund_method} • {new Date(rf.created_at).toLocaleString('vi-VN')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        show={Boolean(confirmState)}
        title={confirmState?.title || 'Xác nhận'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Xác nhận'}
        variant={confirmState?.variant || 'primary'}
        loading={updating}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => !updating && setConfirmState(null)}
      />

      <ReasonDialog
        show={Boolean(reasonState)}
        title={reasonState?.title || 'Nhập lý do'}
        description={reasonState?.description || ''}
        label={reasonState?.label || 'Lý do'}
        defaultValue={reasonState?.defaultValue || ''}
        confirmText={reasonState?.confirmText || 'Xác nhận'}
        variant={reasonState?.variant || 'danger'}
        minLength={1}
        loading={updating}
        onConfirm={(val) => reasonState?.onConfirm?.(val)}
        onClose={() => !updating && setReasonState(null)}
      />

      <PromptDialog
        show={Boolean(promptState)}
        title={promptState?.title || 'Nhập thông tin'}
        description={promptState?.description || ''}
        label={promptState?.label || 'Nội dung'}
        placeholder={promptState?.placeholder || ''}
        inputType={promptState?.inputType || 'text'}
        defaultValue={promptState?.defaultValue || ''}
        required={promptState?.required ?? true}
        confirmText={promptState?.confirmText || 'Xác nhận'}
        variant={promptState?.variant || 'primary'}
        loading={updating}
        onConfirm={(val) => promptState?.onConfirm?.(val)}
        onClose={() => !updating && setPromptState(null)}
      />
    </div>
  );
}
