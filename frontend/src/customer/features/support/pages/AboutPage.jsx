import { useState, useEffect } from 'react';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import supportService from '../api/support.api';
import PageSectionsView from '../components/PageSectionsView';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';

const AboutPage = () => {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAbout = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await supportService.getPageBySlug('about');
        setPage(res.data);
      } catch (err) {
        setError(err.message || 'Không thể tải thông tin giới thiệu.');
      } finally {
        setLoading(false);
      }
    };
    fetchAbout();
  }, []);

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '75vh', paddingTop: '16px' }}>
      <CustomerBreadcrumb items={[{ label: 'Giới thiệu' }]} />
      <Container className="pt-2 pb-5" style={{ maxWidth: '960px' }}>
        <PageSectionsView page={page} loading={loading} error={error} />
        {!loading && !error && (
          <div className="mt-4 d-flex gap-3 flex-wrap">
            <Button as={Link} to="/tours" variant="primary">
              Khám phá các tour
            </Button>
            <Button as={Link} to="/lien-he" variant="outline-primary">
              Liên hệ với TourGo
            </Button>
          </div>
        )}
      </Container>
    </div>
  );
};

export default AboutPage;
