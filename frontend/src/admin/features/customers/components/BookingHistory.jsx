import { useState } from 'react';
import { Package, CreditCard } from 'lucide-react';

const ORDER_STATUS_META = {
  pending: { label: 'Chờ xác nhận', bg: '#fef3c7', color: '#92400e' },
  confirmed: { label: 'Đã xác nhận', bg: '#dbeafe', color: '#1d4ed8' },
  completed: { label: 'Hoàn thành', bg: '#dcfce7', color: '#166534' },
  cancelled: { label: 'Đã hủy', bg: '#fee2e2', color: '#991b1b' },
};

const PAYMENT_STATUS_META = {
  unpaid: { label: 'Chưa thanh toán', bg: '#f1f5f9', color: '#475569' },
  partially_paid: { label: 'Đã cọc', bg: '#fef3c7', color: '#92400e' },
  paid: { label: 'Đã thanh toán', bg: '#dcfce7', color: '#166534' },
  refunded: { label: 'Đã hoàn tiền', bg: '#ede9fe', color: '#6d28d9' },
  pending: { label: 'Đang xử lý', bg: '#fef3c7', color: '#92400e' },
  success: { label: 'Thành công', bg: '#dcfce7', color: '#166534' },
  failed: { label: 'Thất bại', bg: '#fee2e2', color: '#991b1b' },
  expired: { label: 'Hết hạn', bg: '#f1f5f9', color: '#64748b' },
  cancelled: { label: 'Đã hủy', bg: '#fee2e2', color: '#991b1b' },
};

const PAYMENT_TYPE_LABEL = {
  deposit: 'Đặt cọc',
  remaining: 'Thanh toán còn lại',
  full: 'Thanh toán toàn bộ',
};

function StatusBadge({ meta, fallback }) {
  const style = meta || { label: fallback || '-', bg: '#f1f5f9', color: '#475569' };
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '3px 9px',
        borderRadius: '999px',
        fontSize: '11.5px',
        fontWeight: 600,
        background: style.bg,
        color: style.color,
        whiteSpace: 'nowrap',
      }}
    >
      {style.label}
    </span>
  );
}

/**
 * Hiển thị lịch sử đặt tour và lịch sử thanh toán của khách hàng (II.4 #5)
 */
export default function BookingHistory({ orders = [], payments = [] }) {
  const [activeTab, setActiveTab] = useState('orders');

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          gap: '8px',
          padding: '12px 16px',
          borderBottom: '1px solid #e2e8f0',
          background: '#f8fafc',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: 'none',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: activeTab === 'orders' ? '#eff6ff' : 'transparent',
            color: activeTab === 'orders' ? '#1d4ed8' : '#475569',
          }}
        >
          <Package size={16} /> Lịch sử đặt tour ({orders.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          style={{
            padding: '8px 14px',
            borderRadius: '8px',
            border: 'none',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: activeTab === 'payments' ? '#eff6ff' : 'transparent',
            color: activeTab === 'payments' ? '#1d4ed8' : '#475569',
          }}
        >
          <CreditCard size={16} /> Lịch sử thanh toán ({payments.length})
        </button>
      </div>

      <div style={{ padding: '16px', overflowX: 'auto' }}>
        {activeTab === 'orders' ? (
          orders.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '13.5px', margin: 0 }}>
              Khách hàng chưa có đơn đặt tour nào.
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                  <th style={{ padding: '10px 8px' }}>Mã đơn</th>
                  <th style={{ padding: '10px 8px' }}>Ngày đặt</th>
                  <th style={{ padding: '10px 8px' }}>Tour / Số mục</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Tổng tiền</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>Trạng thái đơn</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>Thanh toán</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const firstTitle = order.items?.[0]?.product_name || order.items?.[0]?.title || '';
                  const itemCount = order.items?.length || 0;
                  return (
                    <tr key={order._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: '#0f172a' }}>
                        #{order.order_code}
                      </td>
                      <td style={{ padding: '10px 8px', color: '#475569' }}>
                        {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : '-'}
                      </td>
                      <td style={{ padding: '10px 8px', color: '#334155' }}>
                        {firstTitle ? (
                          <span>
                            {firstTitle}
                            {itemCount > 1 ? ` (+${itemCount - 1} tour)` : ''}
                          </span>
                        ) : (
                          <span>{itemCount} tour</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: '#ea580c' }}>
                        {(order.final_amount ?? order.total_amount ?? 0).toLocaleString('vi-VN')}đ
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <StatusBadge meta={ORDER_STATUS_META[order.order_status]} fallback={order.order_status} />
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <StatusBadge
                          meta={PAYMENT_STATUS_META[order.payment_status]}
                          fallback={order.payment_status}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : payments.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '13.5px', margin: 0 }}>
            Khách hàng chưa có giao dịch thanh toán nào.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '10px 8px' }}>Mã giao dịch</th>
                <th style={{ padding: '10px 8px' }}>Đơn hàng</th>
                <th style={{ padding: '10px 8px' }}>Loại / Cổng</th>
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>Số tiền</th>
                <th style={{ padding: '10px 8px', textAlign: 'center' }}>Trạng thái</th>
                <th style={{ padding: '10px 8px' }}>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment._id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 8px', fontWeight: 600, color: '#0f172a' }}>
                    {payment.app_trans_id || payment._id}
                  </td>
                  <td style={{ padding: '10px 8px', color: '#334155' }}>
                    {payment.order_id?.order_code ? `#${payment.order_id.order_code}` : '-'}
                  </td>
                  <td style={{ padding: '10px 8px', color: '#475569' }}>
                    {PAYMENT_TYPE_LABEL[payment.payment_type] || payment.payment_type} ({payment.provider || 'zalopay'})
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                    {(payment.amount || 0).toLocaleString('vi-VN')}đ
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                    <StatusBadge meta={PAYMENT_STATUS_META[payment.status]} fallback={payment.status} />
                  </td>
                  <td style={{ padding: '10px 8px', color: '#475569' }}>
                    {payment.paid_at || payment.createdAt
                      ? new Date(payment.paid_at || payment.createdAt).toLocaleString('vi-VN')
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
