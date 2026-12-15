import { useState, useEffect } from 'react';
import { Container, Tabs, Tab } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import supportService from '../api/support.api';
import PageSectionsView from '../components/PageSectionsView';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';

const TAB_TO_SLUG = {
  booking: 'guide-booking',
  payment: 'guide-payment',
  refund: 'guide-refund',
};

const TAB_LABELS = {
  booking: 'Hướng dẫn đặt tour',
  payment: 'Thanh toán',
  refund: 'Hoàn / Hủy tour',
};

const SupportGuidePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TAB_TO_SLUG[searchParams.get('tab')] ? searchParams.get('tab') : 'booking';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && TAB_TO_SLUG[tabParam]) {
      setActiveTab((prev) => (tabParam !== prev ? tabParam : prev));
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchGuide = async () => {
      setLoading(true);
      setError('');
      try {
        const slug = TAB_TO_SLUG[activeTab] || 'guide-booking';
        const res = await supportService.getPageBySlug(slug);
        setPage(res.data);
      } catch (err) {
        setError(err.message || 'Không thể tải nội dung hướng dẫn.');
      } finally {
        setLoading(false);
      }
    };
    fetchGuide();
  }, [activeTab]);

  const handleSelect = (key) => {
    if (!key) return;
    setActiveTab(key);
    setSearchParams({ tab: key }, { replace: true });
  };

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '75vh', paddingTop: '16px' }}>
      <CustomerBreadcrumb
        items={[
          { label: 'Hỗ trợ khách hàng' },
          { label: TAB_LABELS[activeTab] || 'Hướng dẫn đặt tour' },
        ]}
      />
      <Container className="pt-2 pb-5" style={{ maxWidth: '960px' }}>
        <Tabs activeKey={activeTab} onSelect={handleSelect} className="mb-4">
          <Tab eventKey="booking" title="Hướng dẫn đặt tour" />
          <Tab eventKey="payment" title="Thanh toán" />
          <Tab eventKey="refund" title="Hoàn / Hủy tour" />
        </Tabs>
        <PageSectionsView page={page} loading={loading} error={error} />
      </Container>
    </div>
  );
};

export default SupportGuidePage;
