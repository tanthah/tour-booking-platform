import { useState, useEffect } from 'react';
import supportService from '../api/support.api';
import CompanyInfoLayout from '../components/CompanyInfoLayout';
import PageSectionsView from '../components/PageSectionsView';

const LegalPage = ({ defaultTab = 'terms' }) => {
  const activeTab = defaultTab === 'privacy' ? 'privacy' : 'terms';
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadPage() {
      setLoading(true);
      setError('');
      try {
        const res = await supportService.getPageBySlug(activeTab);
        if (!active) return;
        setPage(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Không thể tải nội dung.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPage();
    return () => {
      active = false;
    };
  }, [activeTab, reloadKey]);

  return (
    <CompanyInfoLayout activeTab={activeTab}>
      <PageSectionsView
        page={page}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    </CompanyInfoLayout>
  );
};

export default LegalPage;
