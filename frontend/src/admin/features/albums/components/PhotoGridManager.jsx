import { Trash2 } from 'lucide-react';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { PHOTO_CATEGORY_META } from '../constants/albumsConstants';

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
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.875rem', color: '#64748b', fontWeight: 500 }}>Lọc theo nhóm:</span>
        {[
          { key: 'ALL', label: `Tất cả (${photoStats.TOTAL})` },
          { key: 'GROUP', label: `Tập thể đoàn (${photoStats.GROUP})` },
          { key: 'LOCATION', label: `Địa điểm (${photoStats.LOCATION})` },
          { key: 'ACTIVITY', label: `Hoạt động (${photoStats.ACTIVITY})` },
          { key: 'PERSONAL', label: `Ảnh riêng (${photoStats.PERSONAL})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => onCategoryChange(tab.key)}
            style={{
              border: 'none',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '0.813rem',
              fontWeight: 500,
              cursor: 'pointer',
              backgroundColor: categoryFilter === tab.key ? '#2563eb' : '#fff',
              color: categoryFilter === tab.key ? '#fff' : '#475569',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Photos Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Đang tải danh sách ảnh...</div>
      ) : photos.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', backgroundColor: '#fff', borderRadius: '12px', color: '#94a3b8' }}>
          Chưa có ảnh nào trong mục này. Vui lòng tải ảnh lên ở khung phía trên.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: '14px',
          }}
        >
          {photos.map((p) => {
            const catMeta = PHOTO_CATEGORY_META[p.category] || {
              label: p.category,
              color: '#64748b',
              bg: '#f1f5f9',
            };
            return (
              <div
                key={p._id}
                style={{
                  backgroundColor: '#fff',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ position: 'relative', height: '140px', backgroundColor: '#f8fafc' }}>
                  <img
                    src={p.thumbnail_url || p.url}
                    alt={p.caption || 'Photo'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      top: '6px',
                      left: '6px',
                      fontSize: '0.688rem',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: catMeta.bg,
                      color: catMeta.color,
                    }}
                  >
                    {catMeta.label}
                  </span>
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
                    style={{
                      fontSize: '0.813rem',
                      color: p.caption ? '#1e293b' : '#94a3b8',
                      fontStyle: p.caption ? 'normal' : 'italic',
                      marginBottom: '8px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {p.caption || 'Chưa có chú thích'}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: '6px',
                      borderTop: '1px solid #f1f5f9',
                    }}
                  >
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                      {p.category === 'PERSONAL'
                        ? `Gắn: ${p.assigned_customers?.length || 0} khách`
                        : 'Kho nội bộ'}
                    </span>
                    <Can perform={PERMISSIONS.SOUVENIR_PHOTO_DELETE}>
                      <button
                        onClick={() => onDeletePhoto(p)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#ef4444',
                          cursor: 'pointer',
                          padding: '4px',
                        }}
                        title="Xóa ảnh"
                      >
                        <Trash2 size={15} />
                      </button>
                    </Can>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default PhotoGridManager;
