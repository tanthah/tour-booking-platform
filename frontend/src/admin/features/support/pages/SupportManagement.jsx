import { useState, useEffect } from 'react';
import { FileText, HelpCircle, Mail, CheckCircle2 } from 'lucide-react';
import { AdminPageHeader, AdminSummaryCards } from '../../../shared/components';
import supportAdminService from '../api/support.api';
import ContentPagesTab from '../components/ContentPagesTab';
import FaqManagementTab from '../components/FaqManagementTab';
import ContactManagementTab from '../components/ContactManagementTab';

const TABS = [
  { key: 'pages', label: 'Trang nội dung' },
  { key: 'faqs', label: 'Câu hỏi thường gặp (FAQ)' },
  { key: 'contacts', label: 'Liên hệ khách hàng' },
];

const SupportManagement = () => {
  const [activeTab, setActiveTab] = useState('pages');
  const [summaryTick, setSummaryTick] = useState(0);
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
      try {
        setSummaryLoading(true);
        const [pagesRes, faqsRes, contactsRes] = await Promise.all([
          supportAdminService.getPages().catch(() => ({ data: [] })),
          supportAdminService.getFaqs().catch(() => ({ data: [] })),
          supportAdminService.getContacts('all').catch(() => ({ data: [] })),
        ]);
        if (!active) return;
        const pages = Array.isArray(pagesRes?.data) ? pagesRes.data : [];
        const faqs = Array.isArray(faqsRes?.data) ? faqsRes.data : [];
        const contacts = Array.isArray(contactsRes?.data) ? contactsRes.data : [];

        setSummary({
          pagesTotal: pages.length,
          pagesActive: pages.filter((p) => p.is_active !== false).length,
          faqsTotal: faqs.length,
          faqsActive: faqs.filter((f) => f.is_active !== false).length,
          contactsNew: contacts.filter((c) => (c.status || 'new') === 'new').length,
          contactsProcessing: contacts.filter((c) => c.status === 'processing').length,
          contactsResolved: contacts.filter((c) => c.status === 'resolved').length,
          contactsTotal: contacts.length,
        });
      } finally {
        if (active) setSummaryLoading(false);
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, [summaryTick]);

  const handleDataChanged = () => setSummaryTick((t) => t + 1);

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
            active: activeTab === 'pages',
            onClick: () => setActiveTab('pages'),
          },
          {
            key: 'faqs',
            label: 'Câu hỏi FAQ',
            value: summary.faqsTotal,
            subtext: `${summary.faqsActive} câu hỏi đang hiển thị`,
            icon: HelpCircle,
            tone: 'info',
            active: activeTab === 'faqs',
            onClick: () => setActiveTab('faqs'),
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
            active: activeTab === 'contacts',
            onClick: () => setActiveTab('contacts'),
          },
          {
            key: 'contacts_resolved',
            label: 'Liên hệ đã xử lý',
            value: summary.contactsResolved,
            subtext: `Trên tổng ${summary.contactsTotal} yêu cầu`,
            icon: CheckCircle2,
            tone: 'success',
            onClick: () => setActiveTab('contacts'),
          },
        ]}
      />

      <div className="admin-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`admin-tab-btn ${activeTab === t.key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'pages' && <ContentPagesTab onChanged={handleDataChanged} />}
      {activeTab === 'faqs' && <FaqManagementTab onChanged={handleDataChanged} />}
      {activeTab === 'contacts' && <ContactManagementTab onChanged={handleDataChanged} />}
    </div>
  );
};

export default SupportManagement;
