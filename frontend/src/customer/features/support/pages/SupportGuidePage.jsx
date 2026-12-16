import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import supportService from '../api/support.api';
import SupportCenterLayout from '../components/SupportCenterLayout';
import PageSectionsView from '../components/PageSectionsView';

const TAB_TO_SLUG = {
  booking: 'guide-booking',
  payment: 'guide-payment',
  refund: 'guide-refund',
};

const SupportGuidePage = ({ settings }) => {
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = TAB_TO_SLUG[tabParam] ? tabParam : 'booking';

  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadGuide() {
      setLoading(true);
      setError('');
      try {
        const slug = TAB_TO_SLUG[activeTab] || 'guide-booking';
        const res = await supportService.getPageBySlug(slug);
        if (!active) return;
        setPage(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Không thể tải nội dung hướng dẫn.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadGuide();
    return () => {
      active = false;
    };
  }, [activeTab, reloadKey]);

  return (
    <SupportCenterLayout activeKey={activeTab} settings={settings}>
      <PageSectionsView
        page={page}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    </SupportCenterLayout>
  );
};

export default SupportGuidePage;
