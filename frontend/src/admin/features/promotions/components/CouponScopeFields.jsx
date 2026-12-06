import { Target } from 'lucide-react';

const SEASON_OPTIONS = [
  { id: 'SPRING', label: 'Mùa Xuân (T3-T5)' },
  { id: 'SUMMER', label: 'Mùa Hè (T6-T8)' },
  { id: 'AUTUMN', label: 'Mùa Thu (T9-T11)' },
  { id: 'WINTER', label: 'Mùa Đông (T12-T2)' },
];

/**
 * CouponScopeFields — Cấu hình phạm vi áp dụng và đối tượng khách hàng (Admin)
 */
const CouponScopeFields = ({ formData, setFormData, isEdit }) => {
  const handleScopeChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCategoryToggle = (category) => {
    setFormData((prev) => {
      const current = prev.applicable_categories || [];
      const updated = current.includes(category)
        ? current.filter((c) => c !== category)
        : [...current, category];
      return { ...prev, applicable_categories: updated };
    });
  };

  const handleSeasonToggle = (season) => {
    setFormData((prev) => {
      const current = prev.applicable_seasons || [];
      const updated = current.includes(season)
        ? current.filter((s) => s !== season)
        : [...current, season];
      return { ...prev, applicable_seasons: updated };
    });
  };

  return (
    <div className="admin-estimate-box">
      <h4
        className="admin-row-gap-sm"
        style={{ fontSize: '0.9375rem', fontWeight: 700, marginBottom: '14px' }}
      >
        <Target size={16} className="admin-text-primary" />
        <span>Đối tượng & Phạm vi áp dụng</span>
      </h4>

      <div className="admin-grid-2" style={{ gap: '16px', marginBottom: '16px' }}>
        <div>
          <label className="form-label">Đối tượng khách hàng</label>
          <select
            name="user_target"
            value={formData.user_target || 'ALL'}
            onChange={handleScopeChange}
            className="form-control"
          >
            <option value="ALL">Tất cả khách hàng</option>
            <option value="NEW_USER">Chào mừng khách mới (Chưa có đơn)</option>
          </select>
        </div>

        <div>
          <label className="form-label">Phạm vi tour áp dụng</label>
          <select
            name="applies_to"
            value={formData.applies_to || 'ALL'}
            onChange={handleScopeChange}
            className="form-control"
          >
            <option value="ALL">Áp dụng cho tất cả các Tour</option>
            <option value="CATEGORY">Theo danh mục (Trong nước / Nước ngoài)</option>
            <option value="SEASON">Theo mùa du lịch (Xuân / Hạ / Thu / Đông)</option>
          </select>
        </div>
      </div>

      {formData.applies_to === 'CATEGORY' && (
        <div className="admin-scope-subbox">
          <label className="form-label">Chọn danh mục áp dụng:</label>
          <div className="checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={(formData.applicable_categories || []).includes('DOMESTIC')}
                onChange={() => handleCategoryToggle('DOMESTIC')}
              />
              <span>Tour Trong Nước</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={(formData.applicable_categories || []).includes('INTERNATIONAL')}
                onChange={() => handleCategoryToggle('INTERNATIONAL')}
              />
              <span>Tour Nước Ngoài</span>
            </label>
          </div>
        </div>
      )}

      {formData.applies_to === 'SEASON' && (
        <div className="admin-scope-subbox">
          <label className="form-label">Chọn mùa du lịch áp dụng:</label>
          <div className="checkbox-group" style={{ flexWrap: 'wrap' }}>
            {SEASON_OPTIONS.map((season) => (
              <label key={season.id} className="checkbox-label">
                <input
                  type="checkbox"
                  checked={(formData.applicable_seasons || []).includes(season.id)}
                  onChange={() => handleSeasonToggle(season.id)}
                />
                <span>{season.label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {!isEdit && (
        <div
          style={{
            borderTop: '1px solid var(--admin-border)',
            paddingTop: '12px',
            marginTop: '12px',
          }}
        >
          <label className="checkbox-label" style={{ fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={Boolean(formData.is_batch)}
              onChange={(e) => setFormData((prev) => ({ ...prev, is_batch: e.target.checked }))}
            />
            <span>Phát hành số lượng mã riêng biệt theo lô (Batch Coupon)</span>
          </label>

          {formData.is_batch && (
            <div className="admin-grid-2" style={{ gap: '12px', marginTop: '10px' }}>
              <div>
                <label className="form-label">Tiền tố mã (Prefix)</label>
                <input
                  type="text"
                  name="prefix"
                  value={formData.prefix || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      prefix: e.target.value.toUpperCase().trim(),
                    }))
                  }
                  placeholder="VD: HE2026, VIP..."
                  className="form-control"
                />
              </div>

              <div>
                <label className="form-label">Số lượng mã cần sinh</label>
                <input
                  type="number"
                  name="count"
                  min="1"
                  max="200"
                  value={formData.count || 10}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      count: Math.max(1, Number(e.target.value)),
                    }))
                  }
                  className="form-control"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CouponScopeFields;
