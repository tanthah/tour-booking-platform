import { useState, useEffect } from 'react';
import { Form, Button } from 'react-bootstrap';
import { Search, HelpCircle, ChevronDown } from 'lucide-react';
import supportService from '../api/support.api';
import SupportCenterLayout from '../components/SupportCenterLayout';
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

const CATEGORY_LABEL_MAP = CATEGORIES.reduce((acc, item) => {
  acc[item.key] = item.label;
  return acc;
}, {});

const FaqPage = ({ settings }) => {
  const [faqs, setFaqs] = useState([]);
  const [category, setCategory] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [openFaqId, setOpenFaqId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadFaqs() {
      setLoading(true);
      setError('');
      try {
        const res = await supportService.getFaqs({
          category,
          search: submittedSearch,
        });
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setFaqs(list);
        setOpenFaqId((prev) => {
          if (prev && list.some((item) => item._id === prev)) return prev;
          return list[0]?._id || null;
        });
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Không thể tải câu hỏi thường gặp.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFaqs();
    return () => {
      active = false;
    };
  }, [category, submittedSearch, reloadKey]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSubmittedSearch(searchInput.trim());
    setReloadKey((k) => k + 1);
  };

  const handleToggleFaq = (id) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  return (
    <SupportCenterLayout activeKey="faq" settings={settings}>
      <section className="cust-cms-card">
        <header className="cust-cms-header">
          <h2 className="cust-cms-title">Câu hỏi thường gặp (FAQ)</h2>
          <p className="cust-cms-subtitle">
            Giải đáp nhanh các thắc mắc phổ biến khi đặt tour tại TourGo.
          </p>
        </header>

        <Form onSubmit={handleSearch} className="cust-faq-search-row">
          <div className="cust-faq-search-wrap">
            <Search size={16} className="cust-faq-search-icon" aria-hidden="true" />
            <Form.Control
              type="text"
              className="cust-faq-search-input"
              placeholder="Tìm kiếm câu hỏi (ví dụ: ZaloPay, đặt cọc, hủy tour, OTP...)"
              aria-label="Tìm kiếm câu hỏi thường gặp"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" className="px-4 flex-shrink-0">
            Tìm
          </Button>
        </Form>

        <div className="cust-faq-pills" role="group" aria-label="Lọc câu hỏi theo danh mục">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              className={`cust-faq-pill ${category === cat.key ? 'is-active' : ''}`}
              onClick={() => setCategory(cat.key)}
              aria-pressed={category === cat.key}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingState message="Đang tải câu hỏi thường gặp..." />
        ) : error ? (
          <ErrorState
            title="Không thể tải câu hỏi thường gặp"
            message={error}
            onRetry={() => setReloadKey((k) => k + 1)}
          />
        ) : faqs.length === 0 ? (
          <EmptyState
            icon={<HelpCircle size={40} />}
            title="Không tìm thấy câu hỏi phù hợp"
            description="Thử nhập từ khóa khác hoặc xem tất cả danh mục câu hỏi."
            actionLabel="Xem tất cả câu hỏi"
            onAction={() => {
              setSearchInput('');
              setSubmittedSearch('');
              setCategory('all');
              setReloadKey((k) => k + 1);
            }}
            actionVariant="secondary"
          />
        ) : (
          <div className="cust-faq-list">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq._id;
              const panelId = `faq-answer-${faq._id}`;
              return (
                <div key={faq._id} className={`cust-faq-item ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="cust-faq-trigger"
                    onClick={() => handleToggleFaq(faq._id)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <div className="cust-faq-trigger-content">
                      <span className="cust-faq-cat-tag">
                        {CATEGORY_LABEL_MAP[faq.category] || 'Khác'}
                      </span>
                      <span className="cust-faq-question">{faq.question}</span>
                    </div>
                    <ChevronDown size={18} className="cust-faq-chevron" aria-hidden="true" />
                  </button>
                  {isOpen && (
                    <div id={panelId} className="cust-faq-answer">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </SupportCenterLayout>
  );
};

export default FaqPage;
