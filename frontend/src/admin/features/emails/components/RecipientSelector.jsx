import { useEffect, useState } from 'react';
import { Users, RefreshCw, AlertCircle, CheckSquare, Square } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import adminToursApi from '../../tours/api/tours.api';
import adminDeparturesApi from '../../departures/api/departures.api';
import { AdminPagination, StatusBadge } from '../../../shared/components';
import {
  EMAIL_SOURCE_OPTIONS,
  ORDER_STATUS_OPTIONS,
  RECIPIENT_ROLE_MAP,
} from '../constants/emailsConstants';
import { parseAdminError } from '../../../shared/lib/error-handler';

function formatShortDate(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function RecipientSelector({
  sourceType,
  onSourceTypeChange,
  manualEmails,
  onManualEmailsChange,
  filterCriteria,
  onFilterCriteriaChange,
  excludedRefs = [],
  onExcludedRefsChange,
  selectionMode = 'all',
  onSelectionModeChange,
  selectedRefs = [],
  onSelectedRefsChange,
  onPreviewSummaryChange,
}) {
  const [tours, setTours] = useState([]);
  const [departures, setDepartures] = useState([]);
  const [loadingDeps, setLoadingDeps] = useState(false);

  const [onlySelected, setOnlySelected] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [previewPage, setPreviewPage] = useState(1);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    let active = true;
    if (sourceType !== 'departure_filter' || tours.length > 0) return undefined;
    adminToursApi
      .getTours({ page: 1, limit: 100 })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.tours || res?.data?.items || res?.data || [];
        setTours(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sourceType, tours.length]);

  useEffect(() => {
    let active = true;
    const tourId = filterCriteria?.tourId;
    if (sourceType !== 'departure_filter' || !tourId) {
      setDepartures([]);
      return undefined;
    }
    setLoadingDeps(true);
    adminDeparturesApi
      .getDeparturesByTour(tourId, { page: 1, limit: 100 })
      .then((res) => {
        if (!active) return;
        const list = res?.data?.departures || res?.data?.items || res?.data || [];
        setDepartures(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setDepartures([]);
      })
      .finally(() => {
        if (active) setLoadingDeps(false);
      });
    return () => {
      active = false;
    };
  }, [sourceType, filterCriteria?.tourId]);

  const effectiveOnlySelected =
    selectionMode === 'selected' && onlySelected && selectedRefs.length > 0;

  const fetchPreview = async (page = 1) => {
    setLoadingPreview(true);
    setPreviewError('');
    try {
      const res = await adminEmailsApi.previewRecipients({
        sourceType,
        manualEmails,
        filterCriteria,
        excludedRefs,
        selectionMode,
        selectedRefs,
        onlySelected: effectiveOnlySelected,
        page,
        limit: 10,
      });
      const data = res?.data || null;
      setPreviewData(data);
      setPreviewPage(page);
      onPreviewSummaryChange?.(data);
    } catch (err) {
      setPreviewError(parseAdminError(err, 'Không thể tải danh sách người nhận.').message);
    } finally {
      setLoadingPreview(false);
    }
  };

  useEffect(() => {
    const hasInput =
      sourceType === 'manual'
        ? manualEmails.trim().length > 0
        : sourceType === 'newsletter_subscribers'
          ? true
          : Boolean(filterCriteria?.tourId || filterCriteria?.departureId);

    if (!hasInput) {
      setPreviewData(null);
      onPreviewSummaryChange?.(null);
      return undefined;
    }

    const timer = setTimeout(() => {
      fetchPreview(1);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sourceType,
    manualEmails,
    selectionMode,
    effectiveOnlySelected,
    filterCriteria?.tourId,
    filterCriteria?.departureId,
    filterCriteria?.search,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    JSON.stringify(filterCriteria?.orderStatuses || []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    JSON.stringify(excludedRefs || []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    JSON.stringify(selectedRefs || []),
  ]);

  const resetSelection = () => {
    onExcludedRefsChange([]);
    onSelectionModeChange?.('all');
    onSelectedRefsChange?.([]);
    setOnlySelected(false);
  };

  const toggleOrderStatus = (statusVal) => {
    const current = Array.isArray(filterCriteria?.orderStatuses)
      ? filterCriteria.orderStatuses
      : [];
    const next = current.includes(statusVal)
      ? current.filter((s) => s !== statusVal)
      : [...current, statusVal];
    onFilterCriteriaChange({
      ...filterCriteria,
      orderStatuses: next.length > 0 ? next : [statusVal],
    });
  };

  const isRowChecked = (ref) =>
    selectionMode === 'selected' ? selectedRefs.includes(ref) : !excludedRefs.includes(ref);

  const toggleRow = (ref) => {
    if (selectionMode === 'selected') {
      const current = Array.isArray(selectedRefs) ? selectedRefs : [];
      const next = current.includes(ref)
        ? current.filter((item) => item !== ref)
        : [...current, ref];
      onSelectedRefsChange?.(next);
      return;
    }

    const current = Array.isArray(excludedRefs) ? excludedRefs : [];
    const next = current.includes(ref)
      ? current.filter((item) => item !== ref)
      : [...current, ref];
    onExcludedRefsChange(next);
  };

  const pageRefs = (previewData?.items || []).map((item) => item.ref);
  const allPageChecked = pageRefs.length > 0 && pageRefs.every((ref) => isRowChecked(ref));

  const toggleCurrentPage = () => {
    if (pageRefs.length === 0) return;
    if (selectionMode === 'selected') {
      const current = Array.isArray(selectedRefs) ? selectedRefs : [];
      const next = allPageChecked
        ? current.filter((ref) => !pageRefs.includes(ref))
        : Array.from(new Set([...current, ...pageRefs]));
      onSelectedRefsChange?.(next);
      return;
    }

    const current = Array.isArray(excludedRefs) ? excludedRefs : [];
    const next = allPageChecked
      ? Array.from(new Set([...current, ...pageRefs]))
      : current.filter((ref) => !pageRefs.includes(ref));
    onExcludedRefsChange(next);
  };

  const handleSelectAll = () => {
    resetSelection();
  };

  const handleDeselectAll = () => {
    onSelectionModeChange?.('selected');
    onSelectedRefsChange?.([]);
    onExcludedRefsChange([]);
    setOnlySelected(false);
  };

  return (
    <div className="card admin-stack-md">
      <div className="admin-row-between">
        <div className="admin-row-gap-sm">
          <Users size={18} className="admin-text-primary" />
          <h3 className="admin-panel-title" style={{ margin: 0 }}>
            1. Chọn người nhận
          </h3>
        </div>
        {previewData && (
          <span className="admin-badge-count admin-tabular-nums">
            Sẽ gửi: <strong>{previewData.total}</strong> người
          </span>
        )}
      </div>

      <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
        {EMAIL_SOURCE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`btn btn-sm ${
              sourceType === opt.value ? 'btn-primary' : 'btn-secondary'
            }`}
            onClick={() => {
              onSourceTypeChange(opt.value);
              resetSelection();
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {sourceType === 'manual' ? (
        <div>
          <label htmlFor="email-manual-recipients" className="form-label">
            Danh sách địa chỉ email (ngăn cách bởi dấu phẩy, chấm phẩy hoặc xuống dòng)
          </label>
          <textarea
            id="email-manual-recipients"
            rows={4}
            className="form-control admin-mono"
            value={manualEmails}
            onChange={(e) => onManualEmailsChange(e.target.value)}
            placeholder={'khach1@example.com\nkhach2@example.com, khach3@example.com'}
          />
          <div className="admin-cell-sub" style={{ marginTop: '4px' }}>
            Hệ thống tự động loại bỏ email trùng lặp, sai định dạng và các địa chỉ đã bị chặn.
          </div>
        </div>
      ) : sourceType === 'newsletter_subscribers' ? (
        <div className="admin-stack-sm">
          <div>
            <label htmlFor="email-newsletter-search" className="form-label">
              Tìm kiếm email khách đã đăng ký nhận tin (tùy chọn)
            </label>
            <input
              id="email-newsletter-search"
              type="text"
              className="form-control"
              value={filterCriteria?.search || ''}
              onChange={(e) => {
                if (selectionMode === 'all') {
                  onExcludedRefsChange([]);
                }
                onFilterCriteriaChange({
                  ...filterCriteria,
                  search: e.target.value,
                });
              }}
              placeholder="Tìm theo email hoặc tên người đăng ký..."
            />
          </div>
          <div className="admin-cell-sub">
            {selectionMode === 'selected'
              ? 'Đang ở chế độ chọn thủ công: chỉ gửi cho các email bạn tích chọn (có thể tìm nhiều lần để chọn thêm, hoặc bấm "Chọn tất cả").'
              : 'Mặc định chọn tất cả email đang đăng ký nhận tin (bỏ qua email đã hủy/bị chặn). Bạn có thể bỏ tick từng người hoặc bấm "Bỏ chọn tất cả" để chỉ chọn một số email cụ thể.'}
          </div>
        </div>
      ) : (
        <div className="admin-stack-sm">
          <div className="admin-grid-2">
            <div>
              <label htmlFor="email-filter-tour" className="form-label">
                Chọn Tour <span className="admin-text-danger">*</span>
              </label>
              <select
                id="email-filter-tour"
                className="form-control"
                value={filterCriteria?.tourId || ''}
                onChange={(e) => {
                  resetSelection();
                  onFilterCriteriaChange({
                    ...filterCriteria,
                    tourId: e.target.value,
                    departureId: '',
                  });
                }}
              >
                <option value="">-- Chọn Tour --</option>
                {tours.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.title || t.name} ({t.code || 'Tour'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="email-filter-departure" className="form-label">
                Đợt khởi hành (tùy chọn — bỏ trống để lấy tất cả đợt của tour)
              </label>
              <select
                id="email-filter-departure"
                className="form-control"
                disabled={!filterCriteria?.tourId || loadingDeps}
                value={filterCriteria?.departureId || ''}
                onChange={(e) => {
                  resetSelection();
                  onFilterCriteriaChange({
                    ...filterCriteria,
                    departureId: e.target.value,
                  });
                }}
              >
                <option value="">
                  {loadingDeps ? 'Đang tải đợt khởi hành...' : '-- Tất cả đợt khởi hành --'}
                </option>
                {departures.map((d) => (
                  <option key={d._id} value={d._id}>
                    {formatShortDate(d.start_datetime || d.departure_date || d.start_date)} — {d.meeting_point || 'Chưa có điểm hẹn'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="form-label">Trạng thái đơn hàng áp dụng</div>
            <div className="admin-email-chip-row">
              {ORDER_STATUS_OPTIONS.map((st) => {
                const checked = (filterCriteria?.orderStatuses || []).includes(st.value);
                return (
                  <label
                    key={st.value}
                    className={`admin-email-status-pill ${checked ? 'is-selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOrderStatus(st.value)}
                    />
                    <span>{st.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {previewError && (
        <div className="admin-danger-box admin-row-gap-sm">
          <AlertCircle size={16} />
          <span>{previewError}</span>
        </div>
      )}

      {previewData && (
        <div className="admin-stack-sm">
          <div className="admin-row-between" style={{ flexWrap: 'wrap', gap: '8px' }}>
            <div className="admin-cell-sub admin-tabular-nums">
              Khớp: <strong>{previewData.totalMatched}</strong> · Sẽ gửi:{' '}
              <strong>{previewData.total}</strong>
              {selectionMode === 'all' && previewData.excludedCount > 0 && (
                <> · Đã bỏ tick: {previewData.excludedCount}</>
              )}
              {selectionMode === 'selected' && <> · Chế độ chọn thủ công</>}
              {previewData.suppressedCount > 0 &&
                ` · Bị chặn (Suppression): ${previewData.suppressedCount}`}
              {previewData.invalidCount > 0 && ` · Sai định dạng: ${previewData.invalidCount}`}
            </div>

            <div className="admin-row-gap-sm" style={{ flexWrap: 'wrap' }}>
              {(previewData.totalMatched > 0 || selectedRefs.length > 0) && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={
                      loadingPreview ||
                      (selectionMode === 'all' && excludedRefs.length === 0)
                    }
                    onClick={handleSelectAll}
                  >
                    <CheckSquare size={14} />
                    <span>Chọn tất cả</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={
                      loadingPreview ||
                      (selectionMode === 'selected' && selectedRefs.length === 0)
                    }
                    onClick={handleDeselectAll}
                  >
                    <Square size={14} />
                    <span>Bỏ chọn tất cả</span>
                  </button>
                  {selectionMode === 'selected' && selectedRefs.length > 0 && (
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        effectiveOnlySelected ? 'btn-primary' : 'btn-secondary'
                      }`}
                      onClick={() => setOnlySelected((prev) => !prev)}
                    >
                      <span>
                        {effectiveOnlySelected
                          ? 'Hiện toàn bộ danh sách'
                          : `Chỉ xem đã chọn (${previewData.total})`}
                      </span>
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loadingPreview}
                onClick={() => fetchPreview(previewPage)}
              >
                <RefreshCw size={14} className={loadingPreview ? 'spinning' : ''} />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          {previewData.invalidEntries?.length > 0 && (
            <div className="admin-warning-box" style={{ fontSize: '0.8125rem' }}>
              Email không hợp lệ sẽ bị bỏ qua:{' '}
              <span className="admin-mono">{previewData.invalidEntries.slice(0, 8).join(', ')}</span>
              {previewData.invalidEntries.length > 8 &&
                ` (+${previewData.invalidEntries.length - 8} mục khác)`}
            </div>
          )}

          {previewData.items?.length > 0 ? (
            <div className="table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: '44px', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={allPageChecked}
                        aria-label="Chọn tất cả người nhận trên trang này"
                        title="Chọn / bỏ chọn tất cả trên trang này"
                        onChange={toggleCurrentPage}
                      />
                    </th>
                    <th>Email</th>
                    <th>Họ tên</th>
                    {sourceType === 'departure_filter' && <th>Mã đơn</th>}
                    {sourceType === 'newsletter_subscribers' && <th>Ngày đăng ký</th>}
                    <th>Loại</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.items.map((item) => {
                    const isChecked = isRowChecked(item.ref);
                    return (
                      <tr key={item.ref}>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            aria-label={`Chọn gửi cho ${item.email}`}
                            onChange={() => toggleRow(item.ref)}
                          />
                        </td>
                        <td className="admin-mono">{item.email}</td>
                        <td>{item.fullName || '—'}</td>
                        {sourceType === 'departure_filter' && (
                          <td className="admin-mono">{item.orderCode || '—'}</td>
                        )}
                        {sourceType === 'newsletter_subscribers' && (
                          <td className="admin-tabular-nums">
                            {formatShortDate(item.subscribedAt) || '—'}
                          </td>
                        )}
                        <td>
                          <StatusBadge status={item.role} statusMap={RECIPIENT_ROLE_MAP} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-subcard admin-cell-sub" style={{ textAlign: 'center' }}>
              {sourceType === 'newsletter_subscribers'
                ? 'Không tìm thấy email đăng ký nhận tin nào đang hoạt động phù hợp.'
                : 'Không có người nhận nào khớp bộ lọc hiện tại.'}
            </div>
          )}

          {previewData.pagination?.totalPages > 1 && (
            <AdminPagination
              currentPage={previewData.pagination.page}
              totalPages={previewData.pagination.totalPages}
              totalItems={previewData.pagination.total}
              pageSize={previewData.pagination.limit}
              onPageChange={(nextPage) => fetchPreview(nextPage)}
            />
          )}
        </div>
      )}
    </div>
  );
}
