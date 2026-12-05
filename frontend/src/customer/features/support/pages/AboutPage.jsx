import { useState, useEffect } from 'react';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import supportService from '../api/support.api';
import PageSectionsView from '../components/PageSectionsView';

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
    <Container className="py-5" style={{ maxWidth: '960px' }}>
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
  );
};

export default AboutPage;
