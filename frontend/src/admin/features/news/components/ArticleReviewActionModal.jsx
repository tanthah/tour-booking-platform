import { useState } from 'react';
import { CheckCircle, AlertTriangle, Send, Loader2 } from 'lucide-react';
import articleService from '../api/news.api';
import { AdminModal, GlobalAlert } from '../../../shared/components';
import { parseAdminError } from '../../../shared/lib/error-handler';

function ReviewActionForm({ article, actionType, onHide, onSuccess, onLoadingChange }) {
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isRequestChanges = actionType === 'REQUEST_CHANGES';
  const isApprove = actionType === 'APPROVE';
  const isPublish = actionType === 'PUBLISH';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isRequestChanges && !comment.trim()) {
      setError('Vui lòng nhập lý do / phản hồi cần chỉnh sửa');
      return;
    }

    try {
      setLoading(true);
      onLoadingChange(true);
      setError('');

      if (isRequestChanges) {
        await articleService.requestChanges(article._id, comment.trim());
      } else if (isApprove) {
        await articleService.approveArticle(article._id, comment.trim());
      } else if (isPublish) {
        await articleService.publishArticle(article._id);
      }

      onSuccess?.(
        isRequestChanges
          ? 'Đã yêu cầu chỉnh sửa bài viết'
          : isApprove
            ? 'Phê duyệt bài viết thành công'
            : 'Xuất bản bài viết thành công',
      );
      onHide();
    } catch (err) {
      setError(parseAdminError(err, 'Thao tác xét duyệt thất bại').message);
    } finally {
      setLoading(false);
      onLoadingChange(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="admin-stack-sm">
      {error && <GlobalAlert variant="error" message={error} onDismiss={() => setError('')} />}

      <div className="admin-subcard admin-subcard--muted">
        <span className="admin-cell-sub" style={{ display: 'block', marginBottom: '2px' }}>
          Bài viết:
        </span>
        <div className="admin-cell-strong">{article?.title}</div>
        {article?.summary && (
          <div className="admin-cell-sub admin-truncate-cell" style={{ maxWidth: '100%' }}>
            {article.summary}
          </div>
        )}
      </div>

      {isRequestChanges && (
        <div>
          <label className="form-label">
            Nội dung yêu cầu chỉnh sửa <span className="admin-text-danger">*</span>
          </label>
          <textarea
            rows={4}
            className="form-control"
            placeholder="Nêu rõ các điểm cần sửa chữa hoặc bổ sung cho tác giả..."
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (error) setError('');
            }}
            autoFocus
          />
          <small className="admin-field-help">
            Tác giả bài viết sẽ nhận được nhận xét này để hoàn thiện bản viết.
          </small>
        </div>
      )}

      {isApprove && (
        <div>
          <label className="form-label">Ghi chú duyệt bài (tùy chọn)</label>
          <textarea
            rows={2}
            className="form-control"
            placeholder="Ghi chú thêm cho tác giả nếu có..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>
      )}

      {isPublish && (
        <p className="admin-cell-sub" style={{ margin: 0 }}>
          Bài viết sẽ được công khai ngay lập tức trên trang tin tức cho tất cả khách hàng.
        </p>
      )}

      <div className="admin-row-gap-sm" style={{ justifyContent: 'flex-end', marginTop: '8px' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onHide}
          disabled={loading}
        >
          Hủy
        </button>
        <button
          type="submit"
          className={`btn btn-sm ${
            isRequestChanges ? 'btn-danger' : isApprove ? 'btn-success' : 'btn-primary'
          }`}
          disabled={loading}
        >
          {loading && <Loader2 size={14} className="spinning" />}
          <span>
            {isRequestChanges
              ? 'Gửi yêu cầu sửa'
              : isApprove
                ? 'Xác nhận phê duyệt'
                : 'Xuất bản ngay'}
          </span>
        </button>
      </div>
    </form>
  );
}

function ArticleReviewActionModal({ show, onHide, article, actionType, onSuccess }) {
  const [submitting, setSubmitting] = useState(false);

  const isRequestChanges = actionType === 'REQUEST_CHANGES';
  const isApprove = actionType === 'APPROVE';

  return (
    <AdminModal
      show={show}
      onClose={onHide}
      loading={submitting}
      title={
        <span className="admin-row-gap-sm">
          {isRequestChanges ? (
            <>
              <AlertTriangle size={18} className="admin-text-danger" />
              <span>Yêu cầu chỉnh sửa bài viết</span>
            </>
          ) : isApprove ? (
            <>
              <CheckCircle size={18} className="admin-text-success" />
              <span>Phê duyệt bài viết</span>
            </>
          ) : (
            <>
              <Send size={18} className="admin-text-primary" />
              <span>Xuất bản bài viết</span>
            </>
          )}
        </span>
      }
    >
      {show && (
        <ReviewActionForm
          article={article}
          actionType={actionType}
          onHide={onHide}
          onSuccess={onSuccess}
          onLoadingChange={setSubmitting}
        />
      )}
    </AdminModal>
  );
}

export default ArticleReviewActionModal;
