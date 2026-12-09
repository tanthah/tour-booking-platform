import { useState, useEffect } from 'react';
import { Flag, RefreshCw, Edit2, Check, CheckCircle2, Clock, Compass } from 'lucide-react';
import { listGuidesAdmin, updateGuideProfileAdmin } from '../api/journeys.api';
import Can from '../../../shared/components/Can';
import {
  AdminPageHeader,
  AdminFilterBar,
  AdminDataTable,
  AdminSummaryCards,
  StatusBadge,
  AdminModal,
  GlobalAlert,
} from '../../../shared/components';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';

export default function GuideManagement() {
  const { showSuccess, showError } = useAdminFeedback();

  const [guides, setGuides] = useState([]);
  const [summary, setSummary] = useState({ total: 0, available: 0, busy: 0, leading: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [showAllStaff, setShowAllStaff] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Edit profile modal
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({
    is_tour_guide: true,
    license_number: '',
    languagesText: '',
    specialtiesText: '',
    is_available: true,
  });
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      try {
        const res = await listGuidesAdmin({ include_candidates: false });
        if (!active) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        setSummary({
          total: list.length,
          available: list.filter((g) => g.guide_profile?.is_available !== false).length,
          busy: list.filter((g) => g.guide_profile?.is_available === false).length,
          leading: list.filter((g) => (g.active_journeys?.length || 0) > 0).length,
        });
      } catch {
        // Bỏ qua lỗi tải thống kê phụ
      }
    }
    loadSummary();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        setError('');
        const params = { include_candidates: showAllStaff };
        if (search.trim()) params.search = search.trim();
        if (availFilter !== '') params.is_available = availFilter;
        const res = await listGuidesAdmin(params);
        if (!active) return;
        setGuides(res?.data || []);
      } catch (err) {
        if (!active || isCanceledError(err)) return;
        setError(parseAdminError(err, 'Không thể tải danh sách Hướng dẫn viên').message);
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [search, availFilter, showAllStaff, reloadKey]);

  const openEdit = (u) => {
    setEditTarget(u);
    setSaveError('');
    setForm({
      is_tour_guide: Boolean(u.is_tour_guide),
      license_number: u.guide_profile?.license_number || '',
      languagesText: (u.guide_profile?.languages || []).join(', '),
      specialtiesText: (u.guide_profile?.specialties || []).join(', '),
      is_available: u.guide_profile?.is_available ?? true,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      await updateGuideProfileAdmin(editTarget._id, {
        is_tour_guide: form.is_tour_guide,
        guide_profile: {
          license_number: form.license_number,
          languages: form.languagesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          specialties: form.specialtiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          is_available: form.is_available,
        },
      });
      showSuccess('Cập nhật hồ sơ Hướng dẫn viên thành công!');
      setEditTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      const msg = parseAdminError(err, 'Lỗi khi cập nhật hồ sơ HDV').message;
      setSaveError(msg);
      showError(msg);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'guide',
      title: 'Hướng dẫn viên',
      render: (g) => (
        <div>
          <div className="admin-cell-strong">{g.full_name}</div>
          <div className="admin-cell-sub">
            {g.email} • {g.phone}
          </div>
        </div>
      ),
    },
    {
      key: 'license',
      title: 'Thẻ HDV & Ngoại ngữ',
      render: (g) => (
        <div className="admin-cell-sub">
          <div>
            Thẻ: <strong>{g.guide_profile?.license_number || 'Chưa cập nhật'}</strong>
          </div>
          <div>Ngôn ngữ: {(g.guide_profile?.languages || []).join(', ') || 'Tiếng Việt'}</div>
        </div>
      ),
    },
    {
      key: 'journeys',
      title: 'Chuyến đang dẫn',
      align: 'center',
      render: (g) => (
        <span
          className={`admin-cell-strong ${
            (g.active_journeys?.length || 0) > 0 ? 'admin-text-primary' : 'admin-text-muted'
          }`}
        >
          {g.active_journeys?.length || 0} chuyến
        </span>
      ),
    },
    {
      key: 'status',
      title: 'Trạng thái HDV',
      align: 'center',
      render: (g) =>
        !g.is_tour_guide ? (
          <StatusBadge tone="neutral" label="Chưa gắn cờ HDV" />
        ) : g.guide_profile?.is_available !== false ? (
          <StatusBadge tone="success" label="Sẵn sàng" />
        ) : (
          <StatusBadge tone="warning" label="Đang bận" />
        ),
    },
    {
      key: 'actions',
      title: 'Hành động',
      align: 'center',
      render: (g) => (
        <Can perform="guide.manage">
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() => openEdit(g)}
          >
            <Edit2 size={14} /> Hồ sơ HDV
          </button>
        </Can>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title={
          <span className="admin-row-gap-sm">
            <Flag size={24} className="admin-text-primary" /> Quản lý Hướng dẫn viên (HDV)
          </span>
        }
        subtitle="Quản lý hồ sơ chuyên môn, ngoại ngữ, lịch dẫn đoàn và gắn cờ Hướng dẫn viên cho nhân sự"
        actions={
          <>
            <label
              className="checkbox-label admin-subcard admin-subcard--muted"
              style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
            >
              <input
                type="checkbox"
                checked={showAllStaff}
                onChange={(e) => setShowAllStaff(e.target.checked)}
              />
              <span>Hiển thị tất cả nhân sự (để gắn cờ HDV)</span>
            </label>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
          </>
        }
      />

      <AdminSummaryCards
        loading={loading && guides.length === 0}
        items={[
          {
            key: 'total',
            label: 'Tổng Hướng dẫn viên',
            value: summary.total,
            icon: Flag,
            tone: 'primary',
            active: availFilter === '' && !showAllStaff,
            onClick: () => {
              setShowAllStaff(false);
              setAvailFilter('');
            },
          },
          {
            key: 'available',
            label: 'Sẵn sàng dẫn đoàn',
            value: summary.available,
            icon: CheckCircle2,
            tone: 'success',
            active: availFilter === 'true',
            onClick: () => setAvailFilter(availFilter === 'true' ? '' : 'true'),
          },
          {
            key: 'busy',
            label: 'Đang bận',
            value: summary.busy,
            icon: Clock,
            tone: 'warning',
            active: availFilter === 'false',
            onClick: () => setAvailFilter(availFilter === 'false' ? '' : 'false'),
          },
          {
            key: 'leading',
            label: 'Đang có chuyến dẫn',
            value: summary.leading,
            icon: Compass,
            tone: 'info',
          },
        ]}
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên, email, số thẻ HDV..."
        onSearchSubmit={() => setReloadKey((k) => k + 1)}
        filters={[
          {
            key: 'avail',
            label: 'Sẵn sàng',
            value: availFilter,
            onChange: setAvailFilter,
            options: [
              { value: '', label: 'Tất cả' },
              { value: 'true', label: 'Sẵn sàng dẫn đoàn' },
              { value: 'false', label: 'Đang bận' },
            ],
          },
        ]}
        onClearFilters={() => {
          setSearch('');
          setAvailFilter('');
        }}
      />

      <AdminDataTable
        columns={columns}
        data={guides}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        emptyMessage="Chưa có Hướng dẫn viên nào (hãy bật 'Hiển thị tất cả nhân sự' để gắn cờ HDV)"
      />

      <AdminModal
        show={Boolean(editTarget)}
        onClose={() => !saving && setEditTarget(null)}
        loading={saving}
        title={editTarget ? `Hồ sơ HDV — ${editTarget.full_name}` : 'Hồ sơ HDV'}
      >
        <form onSubmit={handleSave} className="admin-stack-sm">
          {saveError && (
            <GlobalAlert variant="error" message={saveError} onDismiss={() => setSaveError('')} />
          )}

          <label className="checkbox-label" style={{ fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={form.is_tour_guide}
              onChange={(e) => setForm({ ...form, is_tour_guide: e.target.checked })}
            />
            <span>Gắn cờ là Hướng dẫn viên du lịch (is_tour_guide)</span>
          </label>

          <div>
            <label className="form-label">Số thẻ HDV</label>
            <input
              type="text"
              className="form-control"
              value={form.license_number}
              onChange={(e) => setForm({ ...form, license_number: e.target.value })}
              placeholder="VD: HDV-QT-2026-001"
            />
          </div>

          <div>
            <label className="form-label">Ngoại ngữ (ngăn cách dấu phẩy)</label>
            <input
              type="text"
              className="form-control"
              value={form.languagesText}
              onChange={(e) => setForm({ ...form, languagesText: e.target.value })}
              placeholder="Tiếng Việt, Tiếng Anh, Tiếng Nhật"
            />
          </div>

          <div>
            <label className="form-label">Tuyến chuyên môn (ngăn cách dấu phẩy)</label>
            <input
              type="text"
              className="form-control"
              value={form.specialtiesText}
              onChange={(e) => setForm({ ...form, specialtiesText: e.target.value })}
              placeholder="Miền Bắc, Tây Nguyên, Nhật Bản"
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.is_available}
              onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
            />
            <span>Đang sẵn sàng nhận đoàn</span>
          </label>

          <div
            className="admin-row-gap-sm"
            style={{ justifyContent: 'flex-end', marginTop: '8px' }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setEditTarget(null)}
              disabled={saving}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
