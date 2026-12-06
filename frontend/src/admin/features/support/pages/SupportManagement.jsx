import { useState } from 'react';
import { AdminPageHeader } from '../../../shared/components';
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

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Trang thông tin & Hỗ trợ"
        subtitle="Chỉnh sửa nội dung Giới thiệu, Điều khoản, Bảo mật, Hướng dẫn, FAQ và Liên hệ khách hàng"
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

      {activeTab === 'pages' && <ContentPagesTab />}
      {activeTab === 'faqs' && <FaqManagementTab />}
      {activeTab === 'contacts' && <ContactManagementTab />}
    </div>
  );
};

export default SupportManagement;
