import { useState, useEffect } from 'react';
import { Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Compass, Headphones } from 'lucide-react';
import supportService from '../api/support.api';
import CompanyInfoLayout from '../components/CompanyInfoLayout';
import PageSectionsView from '../components/PageSectionsView';

const AboutPage = () => {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadAbout() {
      setLoading(true);
      setError('');
      try {
        const res = await supportService.getPageBySlug('about');
        if (!active) return;
        setPage(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Không thể tải thông tin giới thiệu.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAbout();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const footerActions = (
    <>
      <Button
        as={Link}
        to="/tours"
        variant="primary"
        className="d-inline-flex align-items-center gap-2"
      >
        <Compass size={16} aria-hidden="true" />
        <span>Khám phá các tour</span>
      </Button>
      <Button
        as={Link}
        to="/lien-he"
        variant="outline-primary"
        className="d-inline-flex align-items-center gap-2"
      >
        <Headphones size={16} aria-hidden="true" />
        <span>Liên hệ với TourGo</span>
      </Button>
    </>
  );

  return (
    <CompanyInfoLayout activeTab="about">
      <PageSectionsView
        page={page}
        loading={loading}
        error={error}
        onRetry={() => setReloadKey((k) => k + 1)}
        footerActions={footerActions}
      />
    </CompanyInfoLayout>
  );
};

export default AboutPage;
