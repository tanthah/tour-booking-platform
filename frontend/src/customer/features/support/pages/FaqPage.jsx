import { useState, useEffect, useRef, useCallback } from 'react';
import { Container, Accordion, Form, InputGroup, Button } from 'react-bootstrap';
import { Search, HelpCircle } from 'lucide-react';
import supportService from '../api/support.api';
import CustomerBreadcrumb from '../../../shared/components/CustomerBreadcrumb';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import EmptyState from '../../../shared/components/EmptyState';

const CATEGORIES = [
  { key: 'all', label: 'Tất cả' },
  { key: 'booking', label: 'Đặt tour' },
  { key: 'payment', label: 'Thanh toán' },
  { key: 'refund', label: 'Hoàn / Hủy' },
  { key: 'account', label: 'Tài khoản' },
  { key: 'other', label: 'Khác' },
];

const FaqPage = () => {
  const [faqs, setFaqs] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const searchRef = useRef(search);

  useEffect(() => {
    searchRef.current = search;
  }, [search]);

  const fetchFaqs = useCallback(async (cat, q) => {
    setLoading(true);
    setError('');
    try {
      const res = await supportService.getFaqs({ category: cat, search: q });
      setFaqs(res.data || []);
    } catch (err) {
      setError(err.message || 'Không thể tải câu hỏi thường gặp.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFaqs(category, searchRef.current);
  }, [category, fetchFaqs]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchFaqs(category, search);
  };

  return (
    <div style={{ backgroundColor: 'var(--cust-bg-page)', minHeight: '75vh', paddingTop: '16px' }}>
      <CustomerBreadcrumb items={[{ label: 'Câu hỏi thường gặp' }]} />
      <Container className="pt-2 pb-5" style={{ maxWidth: '920px' }}>
        <div className="mb-4">
          <h1 className="fw-bold mb-2" style={{ fontSize: '1.85rem', color: 'var(--cust-text)' }}>
            Câu hỏi thường gặp (FAQ)
          </h1>
          <p className="text-muted mb-0">Giải đáp nhanh các thắc mắc phổ biến khi đặt tour tại TourGo.</p>
        </div>

        <Form onSubmit={handleSearch} className="mb-3">
          <InputGroup>
            <Form.Control
              placeholder="Tìm kiếm câu hỏi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit" variant="primary" className="d-inline-flex align-items-center gap-1">
              <Search size={16} aria-hidden="true" />
              <span>Tìm</span>
            </Button>
          </InputGroup>
        </Form>

        <div className="d-flex flex-wrap gap-2 mb-4">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat.key}
              size="sm"
              variant={category === cat.key ? 'primary' : 'outline-secondary'}
              onClick={() => setCategory(cat.key)}
            >
              {cat.label}
            </Button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Đang tải câu hỏi thường gặp..." />
        ) : error ? (
          <ErrorState
            title="Không thể tải câu hỏi thường gặp"
            message={error}
            onRetry={() => fetchFaqs(category, search)}
          />
        ) : faqs.length === 0 ? (
          <EmptyState
            icon={<HelpCircle size={40} />}
            title="Không tìm thấy câu hỏi phù hợp"
            description="Thử nhập từ khóa khác hoặc xem tất cả danh mục câu hỏi."
            actionLabel="Xem tất cả câu hỏi"
            onAction={() => {
              setSearch('');
              setCategory('all');
              fetchFaqs('all', '');
            }}
            actionVariant="secondary"
          />
        ) : (
          <Accordion defaultActiveKey="0" className="cust-card overflow-hidden">
            {faqs.map((faq, idx) => (
              <Accordion.Item eventKey={String(idx)} key={faq._id}>
                <Accordion.Header>{faq.question}</Accordion.Header>
                <Accordion.Body style={{ whiteSpace: 'pre-line', lineHeight: 1.7, color: 'var(--cust-text-secondary)' }}>
                  {faq.answer}
                </Accordion.Body>
              </Accordion.Item>
            ))}
          </Accordion>
        )}
      </Container>
    </div>
  );
};

export default FaqPage;
