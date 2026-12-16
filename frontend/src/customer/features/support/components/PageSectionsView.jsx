import { Fragment, useMemo } from 'react';
import { Calendar } from 'lucide-react';
import LoadingState from '../../../shared/components/LoadingState';
import ErrorState from '../../../shared/components/ErrorState';
import EmptyState from '../../../shared/components/EmptyState';
import { formatDate } from '../../../shared/utils/formatters';
import {
  extractSupportDocumentSource,
  parseInlineTokens,
  parseSupportMarkdown,
} from '../../../../shared/utils/supportMarkdown';

const renderInline = (text, keyPrefix) => {
  const tokens = parseInlineTokens(text);
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.type === 'strong') {
      return <strong key={key}>{token.value}</strong>;
    }
    if (token.type === 'code') {
      return <code key={key}>{token.value}</code>;
    }
    return <Fragment key={key}>{token.value}</Fragment>;
  });
};

const renderBlocks = (blocks) =>
  blocks.map((block, idx) => {
    if (block.type === 'h2') {
      return <h2 key={idx}>{renderInline(block.text, `h2-${idx}`)}</h2>;
    }
    if (block.type === 'h3') {
      return <h3 key={idx}>{renderInline(block.text, `h3-${idx}`)}</h3>;
    }
    if (block.type === 'blockquote') {
      return <blockquote key={idx}>{renderInline(block.text, `bq-${idx}`)}</blockquote>;
    }
    if (block.type === 'ul') {
      return (
        <ul key={idx}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>
              {renderInline(item.text, `ul-${idx}-${itemIdx}`)}
              {item.subItems.length > 0 && (
                <ul>
                  {item.subItems.map((sub, subIdx) => (
                    <li key={subIdx}>{renderInline(sub, `ul-sub-${idx}-${itemIdx}-${subIdx}`)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      );
    }
    if (block.type === 'ol') {
      return (
        <ol key={idx}>
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx}>
              {renderInline(item.text, `ol-${idx}-${itemIdx}`)}
              {item.subItems.length > 0 && (
                <ul>
                  {item.subItems.map((sub, subIdx) => (
                    <li key={subIdx}>{renderInline(sub, `ol-sub-${idx}-${itemIdx}-${subIdx}`)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
    }
    if (block.type === 'table') {
      return (
        <div key={idx} className="cms-table-wrap">
          <table>
            <thead>
              <tr>
                {block.headers.map((header, hIdx) => (
                  <th key={hIdx}>{renderInline(header, `th-${idx}-${hIdx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {block.headers.map((_, cIdx) => (
                    <td key={cIdx}>{renderInline(row[cIdx] || '', `td-${idx}-${rIdx}-${cIdx}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return <p key={idx}>{renderInline(block.text, `p-${idx}`)}</p>;
  });

const PageSectionsView = ({ page, loading, error, onRetry, footerActions }) => {
  const blocks = useMemo(() => {
    const source = extractSupportDocumentSource(page);
    return source ? parseSupportMarkdown(source) : [];
  }, [page]);

  if (loading) {
    return (
      <div className="cust-cms-card">
        <LoadingState message="Đang tải nội dung..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="cust-cms-card">
        <ErrorState title="Không thể tải nội dung" message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (!page) {
    return (
      <div className="cust-cms-card">
        <EmptyState
          title="Nội dung hiện chưa khả dụng"
          description="Thông tin cho mục này đang được cập nhật. Bạn vui lòng quay lại sau."
        />
      </div>
    );
  }

  return (
    <article className="cust-cms-card">
      <header className="cust-cms-header">
        <h2 className="cust-cms-title">{page.title}</h2>
        {page.subtitle && <p className="cust-cms-subtitle">{page.subtitle}</p>}
        {page.updated_at && (
          <div className="cust-cms-updated-pill tabular-nums">
            <Calendar size={14} aria-hidden="true" />
            <span>
              Cập nhật lần cuối: <strong>{formatDate(page.updated_at)}</strong>
            </span>
          </div>
        )}
      </header>

      <div className="cms-prose">{renderBlocks(blocks)}</div>

      {footerActions && <div className="cust-cms-footer">{footerActions}</div>}
    </article>
  );
};

export default PageSectionsView;
