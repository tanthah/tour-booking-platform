const OrderItemsList = ({ items = [] }) => {
  return (
    <div style={{ background: 'var(--cust-surface)', borderRadius: 'var(--cust-radius-lg)', padding: '24px', marginBottom: '20px', border: '1px solid var(--cust-border)' }}>
      <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--cust-text)', marginBottom: '16px' }}>
        Danh Sách Tour Đặt ({items.length})
      </h3>
      {items.map((item) => (
        <div key={item._id} className="d-flex flex-wrap gap-3 pb-3 mb-3 border-bottom">
          {item.main_image && (
            <img
              src={item.main_image}
              alt={item.tour_name}
              style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: 'var(--cust-radius-md)' }}
            />
          )}
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--cust-text)' }}>{item.tour_name}</div>
            <div style={{ fontSize: '12.5px', color: 'var(--cust-muted)' }}>
              Mã: <strong>{item.tour_code || 'N/A'}</strong> | {item.duration || 'N/A'}
            </div>
            {item.departure_date && (
              <div style={{ fontSize: '12.5px', color: 'var(--cust-muted)' }}>
                Khởi hành: <strong>{new Date(item.departure_date).toLocaleDateString('vi-VN')}</strong>
                {(item.meeting_point || item.departure_location) ? ` • Điểm tập trung: ${item.meeting_point || item.departure_location}` : ''}
              </div>
            )}
            <div style={{ fontSize: '13px', color: 'var(--cust-primary)', fontWeight: 600, marginTop: '4px' }}>
              {item.quantity_adult} lớn ({item.price_adult?.toLocaleString('vi-VN')} đ)
              {item.quantity_child > 0 ? `, ${item.quantity_child} trẻ` : ''}
            </div>
          </div>
          <div className="tabular-nums" style={{ textAlign: 'right', fontWeight: 800, color: 'var(--cust-text)', fontSize: '16px' }}>
            {(item.subtotal || 0).toLocaleString('vi-VN')} đ
          </div>
        </div>
      ))}
    </div>
  );
};

export default OrderItemsList;

