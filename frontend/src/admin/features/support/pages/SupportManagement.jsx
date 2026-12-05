import { useState } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import AdminPageHeader from '../../../shared/components/AdminPageHeader';
import ContentPagesTab from '../components/ContentPagesTab';
import FaqManagementTab from '../components/FaqManagementTab';
import ContactManagementTab from '../components/ContactManagementTab';

const SupportManagement = () => {
  const [activeTab, setActiveTab] = useState('pages');

  return (
    <div className="p-4">
      <AdminPageHeader
        title="Quản lý Trang thông tin & Hỗ trợ"
        subtitle="Chỉnh sửa nội dung Giới thiệu, Điều khoản, Bảo mật, Hướng dẫn, FAQ và Liên hệ khách hàng"
      />
      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'pages')} className="mb-4">
        <Tab eventKey="pages" title="Trang nội dung">
          <ContentPagesTab />
        </Tab>
        <Tab eventKey="faqs" title="Câu hỏi thường gặp (FAQ)">
          <FaqManagementTab />
        </Tab>
        <Tab eventKey="contacts" title="Liên hệ khách hàng">
          <ContactManagementTab />
        </Tab>
      </Tabs>
    </div>
  );
};

export default SupportManagement;
