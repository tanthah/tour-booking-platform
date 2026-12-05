import { useState, useEffect, useCallback } from 'react';
import { Flag, RefreshCw, Edit2, X, Check } from 'lucide-react';
import axiosAdmin from '../../../shared/lib/api-client';
import Can from '../../../shared/components/Can';
import { AdminPageHeader, AdminFilterBar, AdminDataTable } from '../../../shared/components';

export default function GuideManagement() {
  const [guides, setGuides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('');
  const [availFilter, setAvailFilter] = useState('');
  const [showAllStaff, setShowAllStaff] = useState(false);

  // Edit profile modal
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm] = useState({
    is_tour_guide: true,
    license_number: '',
    languagesText: '',
    specialtiesText: '',
    is_available: true,
  });
  const [saving, setSaving] = useState(false);

  const fetchGuides = useCallback(async () => {
    try {
      setLoading(true);
      const params = { include_candidates: showAllStaff };
      if (search.trim()) params.search = search.trim();
      if (language.trim()) params.language = language.trim();
      if (availFilter !== '') params.is_available = availFilter;
      const res = await axiosAdmin.get('/admin/guides', { params });
      setGuides(res?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, language, availFilter, showAllStaff]);

  useEffect(() => {
    const t = setTimeout(fetchGuides, 200);
    return () => clearTimeout(t);
  }, [fetchGuides]);

  const openEdit = (u) => {
    setEditTarget(u);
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
    try {
      await axiosAdmin.put(`/admin/guides/${editTarget._id}`, {
        is_tour_guide: form.is_tour_guide,
        guide_profile: {
          license_number: form.license_number,
          languages: form.languagesText.split(',').map((s) => s.trim()).filter(Boolean),
          specialties: form.specialtiesText.split(',').map((s) => s.trim()).filter(Boolean),
          is_available: form.is_available,
        },
      });
      window.alert('Cập nhật hồ sơ Hướng dẫn viên thành công!');
      setEditTarget(null);
      fetchGuides();
    } catch (err) {
      window.alert(err?.message || 'Lỗi khi cập nhật hồ sơ HDV');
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
          <div style={{ fontWeight: 700 }}>{g.full_name}</div>
          <div style={{ fontSize: '12px', color: '#64748b' }}>{g.email} • {g.phone}</div>
        </div>
      ),
    },
    {
      key: 'license',
      title: 'Thẻ HDV & Ngoại ngữ',
      render: (g) => (
        <div style={{ fontSize: '12px' }}>
          <div>Thẻ: <strong>{g.guide_profile?.license_number || 'Chưa cập nhật'}</strong></div>
          <div style={{ color: '#475569' }}>
            Ngôn ngữ: {(g.guide_profile?.languages || []).join(', ') || 'Tiếng Việt'}
          </div>
        </div>
      ),
    },
    {
      key: 'journeys',
      title: 'Chuyến đang dẫn',
      align: 'center',
      render: (g) => (
        <span style={{ fontWeight: 700, color: (g.active_journeys?.length || 0) > 0 ? '#2563eb' : '#64748b' }}>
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
          <span style={{ background: '#f1f5f9', color: '#64748b', padding: '3px 10px', borderRadius: '999px', fontSize: '12px' }}>Chưa gắn cờ HDV</span>
        ) : g.guide_profile?.is_available !== false ? (
          <span style={{ background: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>Sẵn sàng</span>
        ) : (
          <span style={{ background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 600 }}>Đang bận</span>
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
            onClick={() => openEdit(g)}
            style={{ padding: '5px 10px', borderRadius: '6px', background: '#eff6ff', color: '#2563eb', fontSize: '12px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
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
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Flag size={24} color="var(--primary-color)" /> Quản lý Hướng dẫn viên (HDV)
          </span>
        }
        subtitle="Quản lý hồ sơ chuyên môn, ngoại ngữ, lịch dẫn đoàn và gắn cờ Hướng dẫn viên cho nhân sự"
        actions={
          <>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', background: '#f8fafc', padding: '6px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', cursor: 'pointer' }}>
              <input type="checkbox" checked={showAllStaff} onChange={(e) => setShowAllStaff(e.target.checked)} />
              Hiển thị tất cả nhân sự (để gắn cờ HDV)
            </label>
            <button className="btn btn-secondary" onClick={fetchGuides}>
              <RefreshCw size={16} className={loading ? 'spinning' : ''} /> Làm mới
            </button>
          </>
        }
      />

      <AdminFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Tìm theo tên, email, số thẻ HDV..."
        onSearchSubmit={fetchGuides}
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
          setLanguage('');
          setAvailFilter('');
        }}
      />

      <AdminDataTable columns={columns} data={guides} loading={loading} emptyMessage="Chưa có Hướng dẫn viên nào (hãy bật 'Hiển thị tất cả nhân sự' để gắn cờ HDV)" />

      {editTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '480px', background: '#fff', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Hồ sơ HDV — {editTarget.full_name}</strong>
              <button type="button" onClick={() => setEditTarget(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} style={{ padding: '20px', display: 'grid', gap: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px' }}>
                <input
                  type="checkbox"
                  checked={form.is_tour_guide}
                  onChange={(e) => setForm({ ...form, is_tour_guide: e.target.checked })}
                />
                Gắn cờ là Hướng dẫn viên du lịch (is_tour_guide)
              </label>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Số thẻ HDV</label>
                <input
                  type="text"
                  value={form.license_number}
                  onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                  placeholder="VD: HDV-QT-2026-001"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Ngoại ngữ (ngăn cách dấu phẩy)</label>
                <input
                  type="text"
                  value={form.languagesText}
                  onChange={(e) => setForm({ ...form, languagesText: e.target.value })}
                  placeholder="Tiếng Việt, Tiếng Anh, Tiếng Nhật"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>Tuyến chuyên môn (ngăn cách dấu phẩy)</label>
                <input
                  type="text"
                  value={form.specialtiesText}
                  onChange={(e) => setForm({ ...form, specialtiesText: e.target.value })}
                  placeholder="Miền Bắc, Tây Nguyên, Nhật Bản"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                />
                Đang sẵn sàng nhận đoàn
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setEditTarget(null)} style={{ padding: '9px 14px', borderRadius: '8px', background: '#f1f5f9', fontWeight: 600 }}>
                  Hủy
                </button>
                <button type="submit" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '9px 18px', borderRadius: '8px', background: '#2563eb', color: '#fff', fontWeight: 600 }}>
                  <Check size={16} /> {saving ? 'Đang lưu...' : 'Lưu hồ sơ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
