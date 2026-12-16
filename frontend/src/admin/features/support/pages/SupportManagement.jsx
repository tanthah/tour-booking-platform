import { useState, useEffect, useMemo } from 'react';
import { FileText, HelpCircle, Mail, CheckCircle2 } from 'lucide-react';
import { AdminPageHeader, AdminSummaryCards, ConfirmDialog } from '../../../shared/components';
import { parseAdminError, isCanceledError } from '../../../shared/lib/error-handler';
import supportAdminService from '../api/support.api';
import { SUPPORT_SIDEBAR_GROUPS } from '../constants/supportConfig';
import ContentPagesTab from '../components/ContentPagesTab';
import FaqManagementTab from '../components/FaqManagementTab';
import ContactManagementTab from '../components/ContactManagementTab';

const SupportManagement = () => {
  const [selectedKey, setSelectedKey] = useState('about');
  const [lastPageSlug, setLastPageSlug] = useState('about');
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [pendingKey, setPendingKey] = useState(null);

  const [pages, setPages] = useState([]);
  const [pagesLoading, setPagesLoading] = useState(true);
  const [pagesError, setPagesError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summary, setSummary] = useState({
    pagesTotal: 0,
    pagesActive: 0,
    faqsTotal: 0,
    faqsActive: 0,
    contactsNew: 0,
    contactsProcessing: 0,
    contactsResolved: 0,
    contactsTotal: 0,
  });

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      setSummaryLoading(true);
      setPagesLoading(true);
      setPagesError('');
      try {
        const [pagesOutcome, faqsRes, contactsRes] = await Promise.all([
          supportAdminService
            .getPages()
            .then((res) => ({ ok: true, data: res?.data || [] }))
            .catch((err) => ({ ok: false, error: err, data: [] })),
          supportAdminService.getFaqs().catch(() => ({ data: [] })),
          supportAdminService.getContacts('all').catch(() => ({ data: [] })),
        ]);
        if (!active) return;

        if (!pagesOutcome.ok && !isCanceledError(pagesOutcome.error)) {
          setPagesError(
            parseAdminError(pagesOutcome.error, 'Không thể tải danh sách trang.').message
          );
        }

        const pageList = Array.isArray(pagesOutcome.data) ? pagesOutcome.data : [];
        const faqList = Array.isArray(faqsRes?.data) ? faqsRes.data : [];
        const contactList = Array.isArray(contactsRes?.data) ? contactsRes.data : [];

        setPages(pageList);
        setSummary({
          pagesTotal: pageList.length,
          pagesActive: pageList.filter((p) => p.is_active !== false).length,
          faqsTotal: faqList.length,
          faqsActive: faqList.filter((f) => f.is_active !== false).length,
          contactsNew: contactList.filter((c) => (c.status || 'new') === 'new').length,
          contactsProcessing: contactList.filter((c) => c.status === 'processing').length,
          contactsResolved: contactList.filter((c) => c.status === 'resolved').length,
          contactsTotal: contactList.length,
        });
      } finally {
        if (active) {
          setSummaryLoading(false);
          setPagesLoading(false);
        }
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const pageMap = useMemo(() => {
    const map = {};
    pages.forEach((p) => {
      map[p.slug] = p;
    });
    return map;
  }, [pages]);

  const isViewingCmsPage = selectedKey !== 'faqs' && selectedKey !== 'contacts';

  const applySelectKey = (nextKey) => {
    setSelectedKey(nextKey);
    if (nextKey !== 'faqs' && nextKey !== 'contacts') {
      setLastPageSlug(nextKey);
    }
    setIsPageDirty(false);
  };

  const handleRequestSelect = (nextKey) => {
    if (!nextKey || nextKey === selectedKey) return;
    if (isViewingCmsPage && isPageDirty) {
      setPendingKey(nextKey);
      return;
    }
    applySelectKey(nextKey);
  };

  const handleConfirmSwitch = () => {
    if (pendingKey) {
      applySelectKey(pendingKey);
    }
    setPendingKey(null);
  };

  const handlePageSaved = (updatedPage) => {
    if (updatedPage?.slug) {
      setPages((prev) => {
        const next = prev.map((p) => (p.slug === updatedPage.slug ? updatedPage : p));
        setSummary((s) => ({
          ...s,
          pagesTotal: next.length,
          pagesActive: next.filter((p) => p.is_active !== false).length,
        }));
        return next;
      });
    }
    setIsPageDirty(false);
  };

  const handleDataChanged = () => setReloadTick((t) => t + 1);

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Trang thông tin & Hỗ trợ"
        subtitle="Chỉnh sửa nội dung Giới thiệu, Điều khoản, Bảo mật, Hướng dẫn, FAQ và Liên hệ khách hàng"
      />

      <AdminSummaryCards
        loading={summaryLoading && summary.pagesTotal === 0 && summary.faqsTotal === 0}
        items={[
          {
            key: 'pages',
            label: 'Trang nội dung',
            value: summary.pagesTotal,
            subtext: `${summary.pagesActive} trang đang công khai`,
            icon: FileText,
            tone: 'primary',
            active: isViewingCmsPage,
            onClick: () => handleRequestSelect(lastPageSlug || 'about'),
          },
          {
            key: 'faqs',
            label: 'Câu hỏi FAQ',
            value: summary.faqsTotal,
            subtext: `${summary.faqsActive} câu hỏi đang hiển thị`,
            icon: HelpCircle,
            tone: 'info',
            active: selectedKey === 'faqs',
            onClick: () => handleRequestSelect('faqs'),
          },
          {
            key: 'contacts_new',
            label: 'Liên hệ mới',
            value: summary.contactsNew,
            subtext:
              summary.contactsProcessing > 0
                ? `${summary.contactsProcessing} đang xử lý`
                : 'Chưa xử lý',
            icon: Mail,
            tone: 'danger',
            active: selectedKey === 'contacts',
            onClick: () => handleRequestSelect('contacts'),
          },
          {
            key: 'contacts_resolved',
            label: 'Liên hệ đã xử lý',
            value: summary.contactsResolved,
            subtext: `Trên tổng ${summary.contactsTotal} yêu cầu`,
            icon: CheckCircle2,
            tone: 'success',
            onClick: () => handleRequestSelect('contacts'),
          },
        ]}
      />

      <div className="admin-grid-sidebar">
        {/* Sidebar trái hợp nhất 2 nhóm: Trang giới thiệu & Trang hỗ trợ */}
        <div className="card admin-card-flush">
          {SUPPORT_SIDEBAR_GROUPS.map((group) => (
            <div key={group.key}>
              <div className="admin-perm-group-header">
                <span>{group.label}</span>
              </div>
              <div>
                {group.items.map((item) => {
                  const isSelected = item.key === selectedKey;
                  const page = item.type === 'page' ? pageMap[item.key] : null;
                  const isPageActive = page ? page.is_active !== false : true;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleRequestSelect(item.key)}
                      className={`admin-team-member-btn ${isSelected ? 'is-selected' : ''}`}
                    >
                      <div className="admin-cms-nav-row">
                        <span className="admin-cell-strong" style={{ fontSize: '0.85rem' }}>
                          {item.shortLabel}
                        </span>
                        {item.type === 'page' && (
                          <span
                            className={`admin-cms-status-dot ${
                              isPageActive ? 'is-active' : 'is-hidden'
                            }`}
                            title={isPageActive ? 'Đang hiển thị công khai' : 'Đang ẩn'}
                          />
                        )}
                        {item.key === 'contacts' && summary.contactsNew > 0 && (
                          <span
                            className="admin-cms-count-badge admin-cms-count-badge--danger"
                            title={`${summary.contactsNew} liên hệ mới chưa xử lý`}
                          >
                            {summary.contactsNew}
                          </span>
                        )}
                      </div>
                      <div
                        className="admin-cell-sub admin-mono"
                        style={{ fontSize: '0.73rem', marginTop: '2px' }}
                      >
                        {item.publicPath}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Khung làm việc bên phải tương ứng với mục đang chọn trên Sidebar */}
        <div style={{ minWidth: 0 }}>
          {selectedKey === 'faqs' ? (
            <FaqManagementTab onChanged={handleDataChanged} />
          ) : selectedKey === 'contacts' ? (
            <ContactManagementTab onChanged={handleDataChanged} />
          ) : (
            <ContentPagesTab
              key={`${selectedKey}-${pageMap[selectedKey]?.updated_at || 'init'}`}
              page={pageMap[selectedKey] || null}
              selectedSlug={selectedKey}
              loading={pagesLoading}
              loadError={pagesError}
              onRetry={handleDataChanged}
              onSaved={handlePageSaved}
              onDirtyChange={setIsPageDirty}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        show={Boolean(pendingKey)}
        title="Rời mục đang chỉnh sửa?"
        message="Bạn có thay đổi chưa được lưu ở trang hiện tại. Nếu chuyển sang mục khác, các thay đổi này sẽ bị mất."
        confirmText="Chuyển mục"
        cancelText="Ở lại"
        variant="warning"
        onConfirm={handleConfirmSwitch}
        onCancel={() => setPendingKey(null)}
      />
    </div>
  );
};

export default SupportManagement;
