import { useState, useEffect } from 'react';
import { Container, Tabs, Tab } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import supportService from '../api/support.api';
import PageSectionsView from '../components/PageSectionsView';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';

const LegalPage = ({ defaultTab = 'terms' }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    const fetchPage = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await supportService.getPageBySlug(activeTab);
        setPage(res.data);
      } catch (err) {
        setError(err.message || 'Không thể tải nội dung.');
      } finally {
        setLoading(false);
      }
    };
    fetchPage();
  }, [activeTab]);

  const handleSelect = (key) => {
    if (!key) return;
    setActiveTab(key);
    navigate(key === 'privacy' ? '/chinh-sach-bao-mat' : '/dieu-khoan', { replace: true });
  };

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '75vh', paddingTop: '16px' }}>
      <CustomerBreadcrumb
        items={[{ label: activeTab === 'privacy' ? 'Chính sách bảo mật' : 'Điều khoản sử dụng' }]}
      />
      <Container className="pt-2 pb-5" style={{ maxWidth: '960px' }}>
        <Tabs activeKey={activeTab} onSelect={handleSelect} className="mb-4">
          <Tab eventKey="terms" title="Điều khoản sử dụng" />
          <Tab eventKey="privacy" title="Chính sách bảo mật" />
        </Tabs>
        <PageSectionsView page={page} loading={loading} error={error} />
      </Container>
    </div>
  );
};

export default LegalPage;
