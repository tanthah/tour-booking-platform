import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, MessageSquare, Clock, RefreshCw, Users, CreditCard } from 'lucide-react';
import adminOrdersApi from '../api/orders.api';
import { ORDER_STATUS_MAP, PAYMENT_STATUS_MAP } from '../components/OrderDetailModal';
import { StatusBadge } from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';

/**
 * OrderDetailPage (Admin) — Trang chi tiết đơn đặt tour toàn diện cho quản trị viên (II.4 #2)
 */
export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  const loadOrderData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [orderRes, refRes, logRes] = await Promise.all([
        adminOrdersApi.getOrderDetail(id),
        adminOrdersApi.getOrderRefunds(id).catch(() => ({ data: [] })),
        adminOrdersApi.getOrderLogs(id).catch(() => ({ data: [] })),
      ]);
      setOrder(orderRes?.data || null);
      setRefunds(refRes?.data || []);
      setLogs(logRes?.data || []);
    } catch (err) {
      setError(err?.message || 'Không thể tải chi tiết đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrderData();
  }, [loadOrderData]);

  const handleUpdateStatus = async (statusData) => {
    if (!window.confirm('Bạn có chắc chắn muốn cập nhật trạng thái đơn hàng này?')) return;
    try {
      setUpdating(true);
      await adminOrdersApi.updateOrderStatus(id, statusData);
      window.alert('Cập nhật trạng thái thành công!');
      await loadOrderData();
    } catch (err) {
      window.alert(err?.message || 'Không thể cập nhật trạng thái');
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmDeposit = async () => {
    if (!window.confirm('Xác nhận đã nhận tiền đặt cọc 30% cho đơn này?')) return;
    try {
      setUpdating(true);
      await adminOrdersApi.confirmDeposit(id);
      window.alert('Đã xác nhận đặt cọc 30% thành công!');
      await loadOrderData();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi xác nhận đặt cọc');
    } finally {
      setUpdating(false);
    }
  };

  const handleCompanyCancel = async () => {
    const reason = window.prompt('Nhập lý do công ty hủy tour:', 'Công ty thông báo hủy tour');
    if (!reason) return;
    try {
      setUpdating(true);
      await adminOrdersApi.companyCancel(id, { cancel_reason: reason });
      window.alert('Đã hủy tour và tạo yêu cầu hoàn tiền 100% thành công!');
      await loadOrderData();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi hủy tour');
    } finally {
      setUpdating(false);
    }
  };

  const handleResolve = async (action) => {
    const payload = { action };
    if (action === 'EXTEND') {
      const newDeadline = window.prompt('Nhập hạn thanh toán mới (YYYY-MM-DD):');
      if (!newDeadline) return;
      payload.new_deadline = newDeadline;
    } else if (action === 'CANCEL') {
      payload.cancel_reason = window.prompt('Lý do hủy đơn quá hạn:', 'Quá hạn thanh toán') || 'Quá hạn thanh toán';
    }
    try {
      setUpdating(true);
      await adminOrdersApi.resolveOverdue(id, payload);
      window.alert('Xử lý đơn quá hạn thành công!');
      await loadOrderData();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi xử lý đơn quá hạn');
    } finally {
      setUpdating(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    try {
      setUpdating(true);
      await adminOrdersApi.addOrderNote(id, { content: noteContent.trim() });
      setNoteContent('');
      await loadOrderData();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi thêm ghi chú nội bộ');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Đang tải chi tiết đơn hàng...</div>;
  }

  if (error || !order) {
    return (
      <div style={{ padding: '32px' }}>
        <button type="button" className="btn btn-secondary mb-3" onClick={() => navigate('/admin/orders')}>
          <ArrowLeft size={16} /> Quay lại danh sách
        </button>
        <div style={{ color: '#dc2626', background: '#fef2f2', padding: '16px', borderRadius: '10px' }}>
          {error || 'Không tìm thấy đơn hàng'}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/admin/orders')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600, fontSize: '13px' }}
          >
            <ArrowLeft size={16} /> Danh sách đơn
          </button>
          <div>
            <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800 }}>
              Đơn hàng <span style={{ color: '#ea580c' }}>{order.order_code}</span>
            </h2>
            <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>Ngày tạo: {new Date(order.created_at).toLocaleString('vi-VN')}</span>
              <StatusBadge status={order.order_status} statusMap={ORDER_STATUS_MAP} />
              <StatusBadge status={order.payment_status} statusMap={PAYMENT_STATUS_MAP} />
            </div>
          </div>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadOrderData}>
          <RefreshCw size={15} /> Làm mới
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(300px, 1fr)', gap: '18px', alignItems: 'start' }}>
        {/* Cột trái: Tour, Hành khách, Nhật ký & Ghi chú nội bộ */}
        <div style={{ display: 'grid', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            <h4 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700 }}>Thông tin Tour đã đặt ({order.items?.length || 0})</h4>
            {order.items?.map((it) => (
              <div key={it._id} style={{ display: 'flex', gap: '14px', padding: '12px', background: '#f8fafc', borderRadius: '10px', marginBottom: '10px', alignItems: 'center' }}>
                {it.main_image && (
                  <img src={it.main_image} alt={it.tour_name} style={{ width: '96px', height: '68px', objectFit: 'cover', borderRadius: '8px' }} />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>{it.tour_name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                    Mã tour: <code>{it.tour_code || 'N/A'}</code> • Khởi hành: {it.departure_date ? new Date(it.departure_date).toLocaleDateString('vi-VN') : 'Chưa chọn'}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#334155', marginTop: '4px' }}>
                    {it.quantity_adult} người lớn{it.quantity_child > 0 ? `, ${it.quantity_child} trẻ em` : ''}{it.quantity_baby > 0 ? `, ${it.quantity_baby} em bé` : ''} (Tổng: {it.quantity} khách)
                  </div>
                </div>
                <div style={{ fontWeight: 800, color: '#ea580c', fontSize: '15px' }}>
                  {(it.subtotal || 0).toLocaleString('vi-VN')} đ
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            <h4 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={16} /> Danh sách hành khách ({order.booking_customers?.length || 0})
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b' }}>
                    <th style={{ padding: '8px' }}>#</th>
                    <th style={{ padding: '8px' }}>Họ tên</th>
                    <th style={{ padding: '8px' }}>SĐT</th>
                    <th style={{ padding: '8px' }}>Giới tính</th>
                    <th style={{ padding: '8px' }}>Ngày sinh</th>
                    <th style={{ padding: '8px' }}>CCCD/CMND</th>
                  </tr>
                </thead>
                <tbody>
                  {(order.booking_customers || []).map((c, idx) => (
                    <tr key={c._id || idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '8px' }}>{idx + 1}</td>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{c.full_name}</td>
                      <td style={{ padding: '8px' }}>{c.phone}</td>
                      <td style={{ padding: '8px' }}>{c.gender === 'MALE' ? 'Nam' : c.gender === 'FEMALE' ? 'Nữ' : 'Khác'}</td>
                      <td style={{ padding: '8px' }}>{c.date_of_birth ? new Date(c.date_of_birth).toLocaleDateString('vi-VN') : '-'}</td>
                      <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.id_number || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ghi chú nội bộ & Nhật ký đơn */}
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px' }}>
            <h4 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700 }}>Nhật ký xử lý & Ghi chú nội bộ ({logs.length})</h4>
            <Can perform={PERMISSIONS.BOOKING_MANAGE}>
              <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Thêm ghi chú nội bộ (ẩn với khách hàng)..."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={updating || !noteContent.trim()}>
                  <MessageSquare size={14} /> Lưu
                </button>
              </form>
            </Can>
            {logs.length === 0 ? (
              <p style={{ color: '#64748b', fontSize: '13px', margin: 0 }}>Chưa có nhật ký nào.</p>
            ) : (
              logs.map((l) => (
                <div key={l._id} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '10px', marginBottom: '10px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '12px' }}>
                    <span>
                      <strong>{l.action}</strong>{' '}
                      {l.action === 'STAFF_NOTE' && (
                        <span style={{ background: '#fef3c7', color: '#92400e', padding: '1px 6px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>Nội bộ</span>
                      )}{' '}
                      {l.performed_by?.full_name ? `• ${l.performed_by.full_name}` : '• Hệ thống'}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} /> {new Date(l.created_at).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <div style={{ marginTop: '4px', color: '#1e293b' }}>{l.description}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Cột phải: Khách đặt, Tài chính, Hành động, Hoàn tiền */}
        <div style={{ display: 'grid', gap: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', fontSize: '13.5px' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700 }}>Người đặt đơn</h4>
            <div style={{ marginBottom: '6px' }}>Họ tên: <strong>{order.customer_info?.full_name}</strong></div>
            <div style={{ marginBottom: '6px' }}>SĐT: <strong>{order.customer_info?.phone}</strong></div>
            {order.customer_info?.email && <div style={{ marginBottom: '6px' }}>Email: <strong>{order.customer_info.email}</strong></div>}
            {order.customer_info?.note && <div style={{ color: '#64748b' }}>Ghi chú: {order.customer_info.note}</div>}
          </div>

          <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', fontSize: '13.5px' }}>
            <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CreditCard size={16} /> Thanh toán & Xử lý
            </h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span>Hình thức:</span>
              <strong>{order.payment_type === 'DEPOSIT_30' ? 'Đặt cọc 30%' : 'Thanh toán 100%'} ({order.payment_method})</strong>
            </div>
            {order.coupon_code && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16a34a' }}>
                <span>Mã giảm giá ({order.coupon_code}):</span>
                <strong>-{(order.discount_amount || 0).toLocaleString('vi-VN')} đ</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span>Tổng cộng:</span>
              <strong style={{ fontSize: '16px' }}>{(order.total_amount || 0).toLocaleString('vi-VN')} đ</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#16a34a' }}>
              <span>Đã thanh toán:</span>
              <strong>{(order.paid_amount || 0).toLocaleString('vi-VN')} đ</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', color: '#dc2626' }}>
              <span>Số dư còn lại:</span>
              <strong>{(order.remaining_amount || 0).toLocaleString('vi-VN')} đ</strong>
            </div>
            {order.payment_deadline && (
              <div style={{ background: '#eff6ff', color: '#1d4ed8', padding: '8px 10px', borderRadius: '8px', fontSize: '12px', marginBottom: '12px' }}>
                Hạn thanh toán phần còn lại: <strong>{new Date(order.payment_deadline).toLocaleDateString('vi-VN')}</strong>
              </div>
            )}

            <div style={{ display: 'grid', gap: '8px' }}>
              <Can perform={PERMISSIONS.BOOKING_MANAGE}>
                {order.order_status === 'PENDING_PAYMENT' && (
                  <>
                    <button className="btn btn-warning btn-sm" disabled={updating} onClick={handleConfirmDeposit}>Xác nhận cọc 30%</button>
                    <button className="btn btn-primary btn-sm" disabled={updating} onClick={() => handleUpdateStatus({ payment_status: 'PAID' })}>
                      <CheckCircle size={14} /> Xác nhận đủ 100%
                    </button>
                  </>
                )}
                {order.order_status === 'DEPOSIT_CONFIRMED' && (
                  <button className="btn btn-primary btn-sm" disabled={updating} onClick={() => handleUpdateStatus({ payment_status: 'PAID' })}>
                    <CheckCircle size={14} /> Xác nhận đủ 100%
                  </button>
                )}
                {order.order_status === 'CONFIRMED' && (
                  <button className="btn btn-success btn-sm" disabled={updating} onClick={() => handleUpdateStatus({ order_status: 'COMPLETED' })}>
                    Đánh dấu hoàn thành
                  </button>
                )}
              </Can>

              <Can perform={[PERMISSIONS.BOOKING_MANAGE, PERMISSIONS.BOOKING_CANCEL_REVIEW]}>
                {order.order_status === 'AWAITING_STAFF' && (
                  <div style={{ background: '#fef2f2', padding: '10px', borderRadius: '8px', display: 'grid', gap: '6px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#b91c1c' }}>Đơn quá hạn — Chờ xử lý</div>
                    <button className="btn btn-outline-primary btn-sm" disabled={updating} onClick={() => handleResolve('EXTEND')}>Gia hạn thanh toán</button>
                    <button className="btn btn-outline-success btn-sm" disabled={updating} onClick={() => handleResolve('CONFIRM_PAID')}>Xác nhận đã thu đủ</button>
                    <button className="btn btn-outline-danger btn-sm" disabled={updating} onClick={() => handleResolve('CANCEL')}>Hủy đơn quá hạn</button>
                  </div>
                )}
              </Can>

              <Can perform={PERMISSIONS.REFUND_APPROVE}>
                {['PENDING_PAYMENT', 'DEPOSIT_CONFIRMED', 'CONFIRMED'].includes(order.order_status) && (
                  <button className="btn btn-outline-danger btn-sm" disabled={updating} onClick={handleCompanyCancel}>
                    Công ty hủy tour (Hoàn 100%)
                  </button>
                )}
              </Can>
            </div>
          </div>

          {refunds.length > 0 && (
            <div style={{ background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '20px', fontSize: '13px' }}>
              <h4 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 700 }}>Yêu cầu hoàn tiền ({refunds.length})</h4>
              {refunds.map((rf) => (
                <div key={rf._id} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{(rf.refund_amount || 0).toLocaleString('vi-VN')} đ</strong>
                    <span style={{ fontWeight: 700 }}>{rf.status}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    {rf.refund_method} • {new Date(rf.created_at).toLocaleString('vi-VN')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
