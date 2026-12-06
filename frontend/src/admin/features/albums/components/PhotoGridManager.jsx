import { Trash2 } from 'lucide-react';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { PHOTO_CATEGORY_META } from '../constants/albumsConstants';
import { StatusBadge, LoadingState, EmptyState } from '../../../shared/components';

function PhotoGridManager({
  photos = [],
  photoStats,
  loading = false,
  categoryFilter = 'ALL',
  onCategoryChange,
  onDeletePhoto,
}) {
  return (
    <div>
      {/* Filter Bar for Photos */}
      <div className="admin-row-gap-sm" style={{ marginBottom: '16px', flexWrap: 'wrap' }}>
        <span className="admin-cell-sub" style={{ fontWeight: 500 }}>
          Lọc theo nhóm:
        </span>
        {[
          { key: 'ALL', label: `Tất cả (${photoStats.TOTAL})` },
          { key: 'GROUP', label: `Tập thể đoàn (${photoStats.GROUP})` },
          { key: 'LOCATION', label: `Địa điểm (${photoStats.LOCATION})` },
          { key: 'ACTIVITY', label: `Hoạt động (${photoStats.ACTIVITY})` },
          { key: 'PERSONAL', label: `Ảnh riêng (${photoStats.PERSONAL})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onCategoryChange(tab.key)}
            className={`btn btn-sm ${
              categoryFilter === tab.key ? 'btn-primary' : 'btn-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Photos Grid */}
      {loading ? (
        <LoadingState compact message="Đang tải danh sách ảnh..." />
      ) : photos.length === 0 ? (
        <EmptyState
          compact
          title="Chưa có ảnh nào trong mục này."
          description="Vui lòng tải ảnh lên ở khung phía trên."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '14px',
          }}
        >
          {photos.map((p) => (
            <div
              key={p._id}
              className="card admin-card-flush"
              style={{ display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ position: 'relative', height: '140px' }}>
                <img
                  src={p.thumbnail_url || p.url}
                  alt={p.caption || 'Photo'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{ position: 'absolute', top: '6px', left: '6px' }}>
                  <StatusBadge status={p.category} statusMap={PHOTO_CATEGORY_META} />
                </div>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  className={`admin-truncate-cell ${p.caption ? 'admin-cell-strong' : 'admin-cell-sub'}`}
                  style={{
                    fontStyle: p.caption ? 'normal' : 'italic',
                    marginBottom: '8px',
                    fontSize: '0.8125rem',
                    fontWeight: p.caption ? 500 : 400,
                  }}
                >
                  {p.caption || 'Chưa có chú thích'}
                </div>

                <div
                  className="admin-kv-row"
                  style={{
                    paddingTop: '6px',
                    marginBottom: 0,
                    borderTop: '1px solid var(--admin-border-subtle)',
                  }}
                >
                  <span className="admin-cell-sub" style={{ fontSize: '0.75rem' }}>
                    {p.category === 'PERSONAL'
                      ? `Gắn: ${p.assigned_customers?.length || 0} khách`
                      : 'Kho nội bộ'}
                  </span>
                  <Can perform={PERMISSIONS.SOUVENIR_PHOTO_DELETE}>
                    <button
                      type="button"
                      className="icon-btn delete"
                      onClick={() => onDeletePhoto(p)}
                      title="Xóa ảnh"
                      aria-label="Xóa ảnh"
                    >
                      <Trash2 size={15} />
                    </button>
                  </Can>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PhotoGridManager;
