import { Heart } from 'lucide-react';
import { AdminDataTable } from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { CARD_STATUS_META } from '../constants/albumsConstants';

function CustomerAssignmentTab({ customers = [], loading = false, onOpenAssign }) {
  return (
    <div>
      <div
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '16px',
          fontSize: '0.875rem',
          color: '#475569',
        }}
      >
        💡 <strong>Hướng dẫn:</strong> Bấm vào nút <strong>&ldquo;Gắn ảnh riêng&rdquo;</strong> ở từng khách để mở kho ảnh và gắn những bức ảnh chụp riêng cho khách đó. Theo quy định riêng tư, khách chỉ xem và tải được đúng các ảnh được gắn cho riêng mình.
      </div>

      <AdminDataTable
        columns={[
          {
            key: 'full_name',
            title: 'Họ và tên hành khách',
            render: (row) => (
              <div>
                <div style={{ fontWeight: 600, color: '#1e293b' }}>{row.full_name}</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Đơn: <strong>{row.order_code}</strong> · {row.gender || ''}
                </div>
              </div>
            ),
          },
          {
            key: 'contact',
            title: 'Liên hệ',
            render: (row) => (
              <div style={{ fontSize: '0.813rem' }}>
                <div>📞 {row.phone}</div>
                <div style={{ color: '#64748b' }}>✉️ {row.email || 'Không có email'}</div>
              </div>
            ),
          },
          {
            key: 'photos_assigned',
            title: 'Ảnh riêng đã gắn',
            align: 'center',
            width: '160px',
            render: (row) => {
              const count = row.personal_photos_count || 0;
              return (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '12px',
                    backgroundColor: count > 0 ? '#f5f3ff' : '#f1f5f9',
                    color: count > 0 ? '#7c3aed' : '#94a3b8',
                    fontWeight: 600,
                    fontSize: '0.813rem',
                  }}
                >
                  <Heart size={14} fill={count > 0 ? '#7c3aed' : 'none'} />
                  {count} ảnh
                </span>
              );
            },
          },
          {
            key: 'card_status',
            title: 'Trạng thái Thiệp',
            width: '160px',
            render: (row) => {
              if (!row.card) {
                return <span style={{ color: '#94a3b8', fontSize: '0.813rem' }}>Chưa tạo</span>;
              }
              const meta = CARD_STATUS_META[row.card.status] || {
                label: row.card.status,
                color: '#64748b',
              };
              return (
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    backgroundColor: `${meta.color}15`,
                    color: meta.color,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                  }}
                >
                  {meta.label}
                </span>
              );
            },
          },
          {
            key: 'actions',
            title: 'Thao tác',
            align: 'right',
            width: '160px',
            render: (row) => (
              <Can perform={PERMISSIONS.SOUVENIR_PHOTO_ASSIGN}>
                <button
                  className="btn btn-outline-primary btn-sm"
                  style={{
                    fontSize: '0.813rem',
                    padding: '5px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                  onClick={() => onOpenAssign(row)}
                >
                  Gắn ảnh riêng
                </button>
              </Can>
            ),
          },
        ]}
        data={customers}
        loading={loading}
        emptyText="Không có hành khách nào trong đợt khởi hành này."
        rowKey="booking_customer_id"
      />
    </div>
  );
}

export default CustomerAssignmentTab;
