import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  FolderPlus,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  ConfirmDialog,
} from '../../../shared/components';
import Can from '../../../shared/components/Can';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { getCompletedDepartures, createAlbum } from '../api/albums.api';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import { normalizePagination } from '../../../shared/lib/pagination';

function SouvenirDepartures() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useAdminFeedback();

  const [loading, setLoading] = useState(true);
  const [departures, setDepartures] = useState([]);
  const [summary, setSummary] = useState({
    total_departures: 0,
    with_album: 0,
    without_album: 0,
    published_cards: 0,
  });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createTargetDepId, setCreateTargetDepId] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDepartures() {
      try {
        setLoading(true);
        setError(null);
        const res = await getCompletedDepartures({
          page,
          limit: 10,
          search,
        });
        if (!active) return;
        if (res?.success) {
          const list = res.data.items || [];
          setDepartures(list);
          if (res.data.summary) {
            setSummary(res.data.summary);
          } else {
            const withAlbum = list.filter((d) => d.has_album).length;
            setSummary({
              total_departures: res.data.pagination?.total ?? list.length,
              with_album: withAlbum,
              without_album: list.length - withAlbum,
              published_cards: list.reduce((sum, d) => sum + (d.published_cards_count || 0), 0),
            });
          }
          setPagination(normalizePagination(res.data.pagination, { page, limit: 10 }));
        }
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách đợt khởi hành').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDepartures();
    return () => {
      active = false;
    };
  }, [page, search, reloadKey]);

  const handleConfirmCreateAlbum = async () => {
    if (!createTargetDepId) return;
    try {
      setCreating(true);
      const res = await createAlbum({ departure_id: createTargetDepId });
      if (res?.success) {
        showSuccess('Đã tạo Album kỷ niệm thành công');
        setCreateTargetDepId(null);
        navigate(`/admin/souvenirs/albums/${res.data._id}`);
      }
    } catch (err) {
      showError(parseAdminError(err, 'Lỗi khi tạo album').message);
    } finally {
      setCreating(false);
    }
  };

  const columns = [
    {
      key: 'tour_info',
      title: 'Tour / Điểm đến',
      render: (row) => {
        const tour = row.tour || {};
        return (
          <div className="admin-row-gap-md">
            {tour.main_image ? (
              <img
                src={tour.main_image}
                alt={tour.title || tour.name}
                className="admin-thumb-sm"
                style={{ width: '48px', height: '48px', margin: 0, flexShrink: 0 }}
              />
            ) : (
              <div
                className="admin-thumb-placeholder"
                style={{
                  width: '48px',
                  height: '48px',
                  margin: 0,
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Camera size={18} className="admin-text-muted" />
              </div>
            )}
            <div>
              <div className="admin-cell-strong">
                {tour.title || tour.name || 'Tour chưa đặt tên'}
              </div>
              <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                Mã: <strong>{tour.code || 'N/A'}</strong> · {tour.duration || ''}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'departure_date',
      title: 'Ngày khởi hành',
      width: '160px',
      render: (row) => {
        const d = row.start_datetime ? new Date(row.start_datetime) : null;
        return (
          <div>
            <div className="admin-cell-strong">{d ? d.toLocaleDateString('vi-VN') : '---'}</div>
            <div className="admin-cell-sub">
              {d ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}
            </div>
          </div>
        );
      },
    },
    {
      key: 'customers_count',
      title: 'Số khách',
      width: '110px',
      align: 'center',
      render: (row) => <StatusBadge tone="neutral" label={`${row.total_customers} khách`} />,
    },
    {
      key: 'album_status',
      title: 'Trạng thái Album',
      width: '185px',
      render: (row) => {
        if (!row.has_album) {
          return (
            <span className="admin-row-gap-sm admin-cell-sub" style={{ gap: '6px' }}>
              <Clock size={15} /> Chưa tạo Album
            </span>
          );
        }
        return (
          <div>
            <span
              className="admin-row-gap-sm admin-cell-strong admin-text-success"
              style={{ gap: '6px', fontSize: '0.85rem' }}
            >
              <CheckCircle2 size={15} /> Đã có Album
            </span>
            <div
              className="admin-row-gap-sm admin-cell-sub"
              style={{ gap: '4px', marginTop: '2px' }}
            >
              <Camera size={12} /> <strong>{row.album?.photo_count || 0}</strong> ảnh trong kho
            </div>
          </div>
        );
      },
    },
    {
      key: 'cards_progress',
      title: 'Tiến độ Thiệp',
      width: '180px',
      render: (row) => {
        const total = row.total_customers || 0;
        const created = row.cards_count || 0;
        const published = row.published_cards_count || 0;
        const pct = total > 0 ? Math.round((published / total) * 100) : 0;

        return (
          <div>
            <div className="admin-kv-row admin-cell-sub" style={{ marginBottom: '4px' }}>
              <span>Phát hành:</span>
              <strong>
                {published}/{total}
              </strong>
            </div>
            <div className="admin-progress-track">
              <div
                className={`admin-progress-fill ${
                  pct === 100 ? 'admin-progress-fill--complete' : ''
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {created > published && (
              <div className="admin-cell-sub" style={{ marginTop: '2px' }}>
                ({created - published} thiệp chờ duyệt/nháp)
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'actions',
      title: 'Thao tác',
      width: '170px',
      align: 'right',
      render: (row) => {
        if (!row.has_album) {
          return (
            <Can perform={PERMISSIONS.SOUVENIR_ALBUM_CREATE}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={creating && createTargetDepId === row.departure_id}
                onClick={() => setCreateTargetDepId(row.departure_id)}
              >
                <FolderPlus size={15} />
                <span>Tạo Album</span>
              </button>
            </Can>
          );
        }

        return (
          <Can perform={[PERMISSIONS.SOUVENIR_ALBUM_VIEW, PERMISSIONS.SOUVENIR_CARD_VIEW]}>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => navigate(`/admin/souvenirs/albums/${row.album._id}`)}
            >
              <span>Quản lý Album</span> <ArrowRight size={14} />
            </button>
          </Can>
        );
      },
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Thiệp Điện Tử & Album Kỷ Niệm"
        subtitle="Quản lý kho ảnh, gắn ảnh hành khách và tạo thiệp tri ân cho các đợt khởi hành đã hoàn thành"
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={15} className={loading ? 'spinning' : ''} />
            <span>Làm mới</span>
          </button>
        }
      />

      <AdminSummaryCards
        loading={loading && departures.length === 0}
        items={[
          {
            key: 'total',
            label: 'Đợt khởi hành hoàn thành',
            value: summary.total_departures,
            icon: Camera,
            tone: 'primary',
          },
          {
            key: 'with_album',
            label: 'Đã tạo Album',
            value: summary.with_album,
            icon: CheckCircle2,
            tone: 'success',
          },
          {
            key: 'without_album',
            label: 'Chưa tạo Album',
            value: summary.without_album,
            icon: Clock,
            tone: 'warning',
          },
          {
            key: 'published',
            label: 'Thiệp đã phát hành',
            value: summary.published_cards,
            icon: Sparkles,
            tone: 'info',
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Tìm kiếm theo tên hoặc mã tour..."
        onClearFilters={() => {
          setSearch('');
          setPage(1);
        }}
      />

      <AdminDataTable
        columns={columns}
        data={departures}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyText="Không có đợt khởi hành hoàn thành nào phù hợp."
        currentPage={pagination.page}
        pageSize={pagination.limit}
        totalItems={pagination.total}
        totalPages={pagination.totalPages}
        onPageChange={(p) => setPage(p)}
        rowKey="departure_id"
      />

      <ConfirmDialog
        show={Boolean(createTargetDepId)}
        title="Tạo Album kỷ niệm"
        message="Bạn có chắc muốn tạo Album kỷ niệm cho đợt khởi hành này?"
        confirmText="Tạo Album"
        variant="primary"
        loading={creating}
        onConfirm={handleConfirmCreateAlbum}
        onCancel={() => !creating && setCreateTargetDepId(null)}
      />
    </div>
  );
}

export default SouvenirDepartures;
