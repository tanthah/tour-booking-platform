import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, MessageSquare, Clock, ExternalLink, Zap } from 'lucide-react';
import adminOrdersApi from '../api/orders.api';
import {
  ORDER_STATUS_MAP,
  PAYMENT_STATUS_MAP,
  REFUND_STATUS_MAP,
} from '../constants/ordersConstants';
import {
  AdminModal,
  StatusBadge,
  EmptyState,
  ConfirmDialog,
  PromptDialog,
  ReasonDialog,
} from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';

function OrderDetailModal({ show = true, order, updating, onClose, onUpdateStatus }) {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [refunds, setRefunds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [noteContent, setNoteContent] = useState('');
  const [activeTab, setActiveTab] = useState('INFO');
  const [localUpdating, setLocalUpdating] = useState(false);
  const [extraReloadKey, setExtraReloadKey] = useState(0);

  // Dialog states
  const [confirmState, setConfirmState] = useState(null);
  const [reasonState, setReasonState] = useState(null);
  const [promptState, setPromptState] = useState(null);

  const orderId = order?._id;

  useEffect(() => {
    if (!show || !orderId) return;
    let active = true;
    async function loadExtra() {
      try {
        const [refRes, logRes] = await Promise.all([
          adminOrdersApi.getOrderRefunds(orderId).catch(() => ({ data: [] })),
          adminOrdersApi.getOrderLogs(orderId).catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        setRefunds(refRes.data || []);
        setLogs(logRes.data || []);
      } catch {
        // ignore secondary fetch errors
      }
    }
    loadExtra();
    return () => {
      active = false;
    };
  }, [show, orderId, extraReloadKey]);

  const busy = updating || localUpdating;

  const runAction = async (fn, { closeOnSuccess = false, reloadExtra = false, successMsg, fallbackErr }) => {
    try {
      setLocalUpdating(true);
      const res = await fn();
      const msg = typeof successMsg === 'function' ? successMsg(res) : successMsg;
      if (msg) showSuccess(msg);
      setConfirmState(null);
      setReasonState(null);
      setPromptState(null);
      if (closeOnSuccess) {
        onClose();
      } else if (reloadExtra) {
        setExtraReloadKey((k) => k + 1);
      }
    } catch (err) {
      showError(parseAdminError(err, fallbackErr).message);
    } finally {
      setLocalUpdating(false);
    }
  };

  const handleConfirmDeposit = () => {
    setConfirmState({
      title: 'Xác nhận đặt cọc 30%',
      message: 'Xác nhận đã nhận tiền đặt cọc 30% cho đơn này?',
      confirmText: 'Xác nhận cọc',
      variant: 'primary',
      onConfirm: () =>
        runAction(() => adminOrdersApi.confirmDeposit(order._id), {
          closeOnSuccess: true,
          successMsg: 'Đã xác nhận đặt cọc thành công!',
          fallbackErr: 'Lỗi khi xác nhận cọc',
        }),
    });
  };

  const handleCompanyCancel = () => {
    setReasonState({
      title: 'Công ty hủy tour (Hoàn 100%)',
      description: 'Hủy tour và tự động tạo yêu cầu hoàn 100% số tiền khách đã thanh toán.',
      label: 'Lý do công ty hủy tour',
      defaultValue: 'Công ty thông báo hủy tour',
      confirmText: 'Xác nhận hủy tour',
      variant: 'danger',
      onConfirm: (reason) =>
        runAction(() => adminOrdersApi.companyCancel(order._id, { cancel_reason: reason }), {
          closeOnSuccess: true,
          successMsg: 'Đã hủy tour và tạo yêu cầu hoàn 100% thành công!',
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
              adminOrdersApi.resolveOverdue(order._id, {
                action: 'EXTEND',
                new_deadline: newDeadline,
              }),
            {
              closeOnSuccess: true,
              successMsg: 'Gia hạn thanh toán thành công!',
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
          runAction(() => adminOrdersApi.resolveOverdue(order._id, { action: 'CONFIRM_PAID' }), {
            closeOnSuccess: true,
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
              adminOrdersApi.resolveOverdue(order._id, {
                action: 'CANCEL',
                cancel_reason: reason,
              }),
            {
              closeOnSuccess: true,
              successMsg: 'Đã hủy đơn quá hạn thành công!',
              fallbackErr: 'Lỗi khi hủy đơn quá hạn',
            },
          ),
      });
    }
  };

  const handleRefundAction = (refundId, action) => {
    if (action === 'process') {
      setConfirmState({
        title: 'Duyệt hoàn tiền thủ công',
        message: 'Chuyển yêu cầu hoàn tiền này sang trạng thái đang xử lý thủ công?',
        confirmText: 'Duyệt xử lý',
        variant: 'primary',
        onConfirm: () =>
          runAction(
            () =>
              adminOrdersApi.refundAction(refundId, 'process', {
                transaction_id: null,
                note: null,
              }),
            {
              reloadExtra: true,
              successMsg: 'Đã chuyển sang trạng thái đang xử lý hoàn tiền!',
              fallbackErr: 'Lỗi khi thao tác hoàn tiền',
            },
          ),
      });
    } else if (action === 'complete') {
      setPromptState({
        title: 'Hoàn tất hoàn tiền',
        description: 'Nhập mã giao dịch hoàn tiền (nếu có) để lưu đối soát.',
        label: 'Mã giao dịch hoàn tiền',
        placeholder: 'Để trống nếu không có...',
        inputType: 'text',
        defaultValue: '',
        required: false,
        confirmText: 'Hoàn tất',
        variant: 'primary',
        onConfirm: (transactionId) =>
          runAction(
            () =>
              adminOrdersApi.refundAction(refundId, 'complete', {
                transaction_id: transactionId || '',
                note: null,
              }),
            {
              reloadExtra: true,
              successMsg: 'Cập nhật hoàn tiền thành công!',
              fallbackErr: 'Lỗi khi thao tác hoàn tiền',
            },
          ),
      });
    } else if (action === 'fail') {
      setReasonState({
        title: 'Đánh dấu hoàn tiền thất bại',
        label: 'Lý do hoàn tiền thất bại',
        defaultValue: '',
        confirmText: 'Xác nhận thất bại',
        variant: 'danger',
        onConfirm: (note) =>
          runAction(
            () =>
              adminOrdersApi.refundAction(refundId, 'fail', {
                transaction_id: null,
                note,
              }),
            {
              reloadExtra: true,
              successMsg: 'Đã ghi nhận hoàn tiền thất bại.',
              fallbackErr: 'Lỗi khi thao tác hoàn tiền',
            },
          ),
      });
    }
  };

  const handleZaloPayRefund = (refundItem) => {
    const refundId = typeof refundItem === 'string' ? refundItem : refundItem?._id;
    const isSyncOnly =
      typeof refundItem === 'object' &&
      refundItem?.status === 'PROCESSING' &&
      Boolean(refundItem?.m_refund_id);

    setConfirmState({
      title: isSyncOnly ? 'Đồng bộ kết quả hoàn tiền ZaloPay' : 'Hoàn tiền qua ZaloPay Gateway',
      message: isSyncOnly
        ? 'Truy vấn trạng thái hoàn tiền mới nhất từ cổng ZaloPay API?'
        : 'Xác nhận thực hiện hoàn tiền tự động qua cổng ZaloPay API?',
      confirmText: isSyncOnly ? 'Đồng bộ ZaloPay' : 'Hoàn tiền ZaloPay',
      variant: 'primary',
      onConfirm: () =>
        runAction(() => adminOrdersApi.zaloPayRefund(refundId), {
          reloadExtra: true,
          successMsg: (res) =>
            res?.data?.return_code === 3
              ? 'ZaloPay đã tiếp nhận yêu cầu hoàn tiền (Đang xử lý). Bấm Đồng bộ để kiểm tra kết quả.'
              : `Hoàn tiền ZaloPay thành công! Mã ZaloPay: ${res?.data?.zp_refund_id || res?.data?.m_refund_id || 'Đã ghi nhận'}`,
          fallbackErr: 'Lỗi khi hoàn tiền qua ZaloPay',
        }),
    });
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      setLocalUpdating(true);
      await adminOrdersApi.addOrderNote(order._id, { content: noteContent.trim() });
      setNoteContent('');
      showSuccess('Đã lưu ghi chú nội bộ');
      setExtraReloadKey((k) => k + 1);
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi thêm ghi chú').message);
    } finally {
      setLocalUpdating(false);
    }
  };

  if (!order) return null;

  const isPending = order.order_status === 'PENDING_PAYMENT';
  const isAwaitingStaff = order.order_status === 'AWAITING_STAFF';

  return (
    <>
      <AdminModal
        show={show}
        onClose={onClose}
        size="lg"
        loading={busy}
        title={
          <span>
            Đơn hàng: <span className="admin-text-primary">{order.order_code}</span>
          </span>
        }
        subtitle={
          <span className="admin-row-gap-sm" style={{ flexWrap: 'wrap', marginTop: '4px' }}>
            <span>Ngày tạo: {new Date(order.created_at).toLocaleString('vi-VN')}</span>
            <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />
            <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
          </span>
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => {
                onClose();
                navigate(`/admin/orders/${order._id}`);
              }}
            >
              <ExternalLink size={14} /> Mở trang chi tiết
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Đóng
            </button>
          </>
        }
      >
        <div className="admin-tabs" style={{ marginBottom: '16px' }}>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'INFO' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('INFO')}
          >
            Chi tiết
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'REFUNDS' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('REFUNDS')}
          >
            Hoàn tiền ({refunds.length})
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'LOGS' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('LOGS')}
          >
            Nhật ký ({logs.length})
          </button>
        </div>

        {activeTab === 'INFO' && (
          <div className="admin-stack-md">
            <div className="admin-subcard admin-subcard--muted" style={{ fontSize: '0.85rem' }}>
              <div className="admin-cell-strong" style={{ marginBottom: '4px' }}>
                Khách đặt: {order.customer_info?.full_name} | {order.customer_info?.phone}
              </div>
              {order.customer_info?.email && <div>Email: {order.customer_info.email}</div>}
              {order.customer_info?.note && (
                <div className="admin-text-muted">Ghi chú: {order.customer_info.note}</div>
              )}
            </div>

            <div className="admin-stack-sm" style={{ fontSize: '0.85rem' }}>
              <div className="admin-cell-strong">Tour ({order.items?.length || 0})</div>
              {order.items?.map((it) => (
                <div key={it._id} className="admin-subcard admin-subcard--muted">
                  <strong>{it.tour_name}</strong> | {it.quantity} khách |{' '}
                  <span className="admin-cell-strong admin-text-primary">
                    {(it.subtotal || 0).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              ))}
            </div>

            <div
              style={{
                borderTop: '1px solid var(--admin-border)',
                paddingTop: '12px',
                fontSize: '0.875rem',
              }}
            >
              <div className="admin-kv-row">
                <span>Tổng đơn:</span>
                <strong>{(order.total_amount || 0).toLocaleString('vi-VN')} đ</strong>
              </div>
              <div className="admin-kv-row admin-text-success">
                <span>Đã thanh toán:</span>
                <strong>{(order.paid_amount || 0).toLocaleString('vi-VN')} đ</strong>
              </div>
              <div className="admin-kv-row admin-text-danger">
                <span>Còn nợ:</span>
                <strong>{(order.remaining_amount || 0).toLocaleString('vi-VN')} đ</strong>
              </div>
              {order.payment_deadline && (
                <div className="admin-accent-banner" style={{ marginTop: '8px', marginBottom: 0 }}>
                  Hạn thanh toán 100%: {new Date(order.payment_deadline).toLocaleDateString('vi-VN')}{' '}
                  (D-16)
                </div>
              )}
            </div>

            <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
              <Can perform={PERMISSIONS.BOOKING_MANAGE}>
                {isPending && (
                  <>
                    <button
                      type="button"
                      className="btn btn-warning btn-sm"
                      disabled={busy}
                      onClick={handleConfirmDeposit}
                    >
                      Xác nhận cọc 30%
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={busy}
                      onClick={() => onUpdateStatus(order._id, { payment_status: 'PAID' })}
                    >
                      <CheckCircle size={14} /> Xác nhận đủ 100%
                    </button>
                  </>
                )}
                {order.order_status === 'DEPOSIT_CONFIRMED' && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => onUpdateStatus(order._id, { payment_status: 'PAID' })}
                  >
                    <CheckCircle size={14} /> Xác nhận đủ 100%
                  </button>
                )}
                {order.order_status === 'CONFIRMED' && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    disabled={busy}
                    onClick={() => onUpdateStatus(order._id, { order_status: 'COMPLETED' })}
                  >
                    Hoàn thành
                  </button>
                )}
              </Can>

              <Can perform={[PERMISSIONS.BOOKING_MANAGE, PERMISSIONS.BOOKING_CANCEL_REVIEW]}>
                {isAwaitingStaff && (
                  <div
                    className="admin-danger-callout admin-row-gap-sm"
                    style={{ width: '100%', flexWrap: 'wrap', marginBottom: 0 }}
                  >
                    <span className="admin-price-danger" style={{ fontSize: '0.8125rem' }}>
                      Xử lý quá hạn:
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      disabled={busy}
                      onClick={() => handleResolve('EXTEND')}
                    >
                      Gia hạn
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      disabled={busy}
                      onClick={() => handleResolve('CONFIRM_PAID')}
                    >
                      Xác nhận đủ
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      disabled={busy}
                      onClick={() => handleResolve('CANCEL')}
                    >
                      Hủy đơn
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
                    disabled={busy}
                    onClick={handleCompanyCancel}
                  >
                    Công ty hủy tour (Hoàn 100%)
                  </button>
                )}
              </Can>
            </div>
          </div>
        )}

        {activeTab === 'REFUNDS' && (
          <div className="admin-stack-sm" style={{ fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => {
                  onClose();
                  navigate('/admin/cancellations');
                }}
              >
                Mở trang Hủy tour &amp; Hoàn tiền →
              </button>
            </div>

            {refunds.length === 0 ? (
              <EmptyState compact title="Chưa có yêu cầu hoàn tiền nào cho đơn này." />
            ) : (
              refunds.map((rf) => (
                <div key={rf._id} className="admin-subcard">
                  <div className="admin-kv-row">
                    <strong>
                      Hoàn:{' '}
                      <span className="admin-text-accent">
                        {(rf.refund_amount || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </strong>
                    <StatusBadge status={rf.status} statusMap={REFUND_STATUS_MAP} />
                  </div>
                  <div className="admin-cell-sub">
                    Phương thức: {rf.refund_method} | Tạo:{' '}
                    {new Date(rf.created_at).toLocaleString('vi-VN')}
                  </div>
                  {rf.note && (
                    <div className="admin-cell-sub" style={{ marginTop: '4px' }}>
                      Ghi chú: {rf.note}
                    </div>
                  )}
                  <Can perform={PERMISSIONS.REFUND_PROCESS}>
                    <div
                      className="admin-row-gap-sm"
                      style={{ marginTop: '10px', flexWrap: 'wrap' }}
                    >
                      {['PENDING', 'FAILED'].includes(rf.status) && (
                        <>
                          {rf.refund_method === 'ZALOPAY' && (
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              disabled={localUpdating}
                              onClick={() => handleZaloPayRefund(rf)}
                            >
                              <Zap size={13} />{' '}
                              {rf.status === 'FAILED'
                                ? 'Thử lại hoàn ZaloPay'
                                : 'Hoàn tiền ZaloPay Gateway'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={localUpdating}
                            onClick={() => handleRefundAction(rf._id, 'process')}
                          >
                            {rf.status === 'FAILED' ? 'Chuyển duyệt thủ công' : 'Duyệt thủ công'}
                          </button>
                        </>
                      )}
                      {rf.status === 'PROCESSING' && (
                        <>
                          {rf.refund_method === 'ZALOPAY' && (
                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              disabled={localUpdating}
                              onClick={() => handleZaloPayRefund(rf)}
                            >
                              <Zap size={13} />{' '}
                              {rf.m_refund_id
                                ? 'Đồng bộ kết quả ZaloPay'
                                : 'Hoàn tiền ZaloPay Gateway'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={localUpdating}
                            onClick={() => handleRefundAction(rf._id, 'complete')}
                          >
                            Hoàn tất
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={localUpdating}
                            onClick={() => handleRefundAction(rf._id, 'fail')}
                          >
                            Thất bại
                          </button>
                        </>
                      )}
                    </div>
                  </Can>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'LOGS' && (
          <div className="admin-stack-sm" style={{ fontSize: '0.85rem' }}>
            <Can perform={PERMISSIONS.BOOKING_MANAGE}>
              <form onSubmit={handleAddNote} className="admin-row-gap-sm">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Thêm ghi chú nội bộ..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={localUpdating || !noteContent.trim()}
                >
                  <MessageSquare size={14} /> Lưu
                </button>
              </form>
            </Can>

            {logs.length === 0 ? (
              <EmptyState compact title="Chưa có nhật ký nào." />
            ) : (
              logs.map((l) => (
                <div
                  key={l._id}
                  style={{
                    borderBottom: '1px solid var(--admin-border-subtle)',
                    paddingBottom: '8px',
                  }}
                >
                  <div className="admin-kv-row admin-cell-sub" style={{ marginBottom: '2px' }}>
                    <span>
                      <strong>{l.action}</strong>{' '}
                      {l.performed_by?.full_name ? `(${l.performed_by.full_name})` : '(Hệ thống)'}
                    </span>
                    <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                      <Clock size={12} /> {new Date(l.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div>{l.description}</div>
                </div>
              ))
            )}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        show={Boolean(confirmState)}
        title={confirmState?.title || 'Xác nhận'}
        message={confirmState?.message || ''}
        confirmText={confirmState?.confirmText || 'Xác nhận'}
        variant={confirmState?.variant || 'primary'}
        loading={localUpdating}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => !localUpdating && setConfirmState(null)}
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
        loading={localUpdating}
        onConfirm={(val) => reasonState?.onConfirm?.(val)}
        onClose={() => !localUpdating && setReasonState(null)}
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
        loading={localUpdating}
        onConfirm={(val) => promptState?.onConfirm?.(val)}
        onClose={() => !localUpdating && setPromptState(null)}
      />
    </>
  );
}

export default OrderDetailModal;
