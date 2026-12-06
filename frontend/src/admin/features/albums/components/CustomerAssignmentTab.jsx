import { Heart, Info, Phone, Mail } from 'lucide-react';
import { AdminDataTable, StatusBadge } from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { CARD_STATUS_META } from '../constants/albumsConstants';

function CustomerAssignmentTab({ customers = [], loading = false, onOpenAssign }) {
  return (
    <div>
      <div
        className="admin-info-box admin-row-gap-sm"
        style={{ marginBottom: '16px', alignItems: 'flex-start' }}
      >
        <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>
          <strong>Hướng dẫn:</strong> Bấm vào nút <strong>&ldquo;Gắn ảnh riêng&rdquo;</strong> ở
          từng khách để mở kho ảnh và gắn những bức ảnh chụp riêng cho khách đó. Theo quy định riêng
          tư, khách chỉ xem và tải được đúng các ảnh được gắn cho riêng mình.
        </span>
      </div>

      <AdminDataTable
        columns={[
          {
            key: 'full_name',
            title: 'Họ và tên hành khách',
            render: (row) => (
              <div>
                <div className="admin-cell-strong">{row.full_name}</div>
                <div className="admin-cell-sub">
                  Đơn: <strong>{row.order_code}</strong> {row.gender ? `· ${row.gender}` : ''}
                </div>
              </div>
            ),
          },
          {
            key: 'contact',
            title: 'Liên hệ',
            render: (row) => (
              <div className="admin-cell-sub">
                <div className="admin-row-gap-sm" style={{ gap: '5px' }}>
                  <Phone size={12} /> <span>{row.phone || '---'}</span>
                </div>
                <div className="admin-row-gap-sm" style={{ gap: '5px' }}>
                  <Mail size={12} /> <span>{row.email || 'Không có email'}</span>
                </div>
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
                <StatusBadge
                  tone={count > 0 ? 'purple' : 'neutral'}
                  label={
                    <span className="admin-row-gap-sm" style={{ gap: '4px' }}>
                      <Heart size={12} /> {count} ảnh
                    </span>
                  }
                />
              );
            },
          },
          {
            key: 'card_status',
            title: 'Trạng thái Thiệp',
            width: '160px',
            render: (row) => {
              if (!row.card) {
                return <span className="admin-cell-sub">Chưa tạo</span>;
              }
              return <StatusBadge status={row.card.status} statusMap={CARD_STATUS_META} />;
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
                  type="button"
                  className="btn btn-outline-primary btn-sm"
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
