import { useEffect, useState } from 'react';
import { Monitor, Smartphone, Send, FlaskConical, AlertTriangle } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import { parseAdminError } from '../../../shared/lib/error-handler';

export default function EmailPreviewPane({
  sourceType,
  form,
  defaultTestEmail,
  recipientTotal,
  quota,
  onSendTestSuccess,
  onOpenConfirmSend,
}) {
  const [viewport, setViewport] = useState('desktop'); // 'desktop' | 'mobile'
  const [preview, setPreview] = useState({ subject: '', html: '' });
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');

  const [testEmail, setTestEmail] = useState(defaultTestEmail || '');
  const [sendingTest, setSendingTest] = useState(false);
  const [testError, setTestError] = useState('');

  useEffect(() => {
    if (defaultTestEmail && !testEmail) {
      setTestEmail(defaultTestEmail);
    }
  }, [defaultTestEmail, testEmail]);

  const cleanCtaLabel = String(form.ctaLabel || '').trim();
  const cleanCtaUrl = String(form.ctaUrl || '').trim();
  const hasIncompleteCta =
    (Boolean(cleanCtaLabel) && !cleanCtaUrl) || (!cleanCtaLabel && Boolean(cleanCtaUrl));

  useEffect(() => {
    let active = true;
    const hasContent = Boolean(form.subject.trim() || form.bodySource.trim());
    if (!hasContent) {
      setPreview({ subject: '', html: '' });
      setPreviewError('');
      return undefined;
    }

    const timer = setTimeout(async () => {
      setLoadingPreview(true);
      setPreviewError('');
      try {
        // Chỉ đính kèm nút CTA vào bản xem trước khi đã nhập đủ cả nhãn và đường dẫn hợp lệ
        const previewCtaLabel = hasIncompleteCta ? '' : cleanCtaLabel;
        const previewCtaUrl = hasIncompleteCta ? '' : cleanCtaUrl;
        const res = await adminEmailsApi.previewRender({
          sourceType,
          subject: form.subject,
          bodySource: form.bodySource,
          themeColor: form.themeColor,
          ctaLabel: previewCtaLabel,
          ctaUrl: previewCtaUrl,
        });
        if (!active) return;
        setPreview({
          subject: res?.data?.subject || '',
          html: res?.data?.html || '',
        });
      } catch (err) {
        if (!active) return;
        setPreviewError(parseAdminError(err, 'Không thể hiển thị bản xem trước.').message);
      } finally {
        if (active) setLoadingPreview(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    sourceType,
    form.subject,
    form.bodySource,
    form.themeColor,
    cleanCtaLabel,
    cleanCtaUrl,
    hasIncompleteCta,
  ]);

  const handleSendTest = async () => {
    setTestError('');
    if (!form.subject.trim() || !form.bodySource.trim()) {
      setTestError('Vui lòng nhập tiêu đề và nội dung email trước khi gửi thử.');
      return;
    }
    if (hasIncompleteCta) {
      setTestError('Vui lòng nhập đầy đủ cả nhãn nút và đường dẫn CTA (hoặc để trống cả hai).');
      return;
    }
    setSendingTest(true);
    try {
      const res = await adminEmailsApi.sendTest({
        testEmail: testEmail.trim(),
        sourceType,
        subject: form.subject,
        bodySource: form.bodySource,
        themeColor: form.themeColor,
        ctaLabel: form.ctaLabel,
        ctaUrl: form.ctaUrl,
        replyTo: form.replyTo,
      });
      onSendTestSuccess?.(res?.data?.sentTo || testEmail.trim());
    } catch (err) {
      setTestError(parseAdminError(err, 'Gửi email thử thất bại.').message);
    } finally {
      setSendingTest(false);
    }
  };

  const canLaunchCampaign =
    Boolean(form.title.trim()) &&
    Boolean(form.subject.trim()) &&
    Boolean(form.bodySource.trim()) &&
    recipientTotal > 0 &&
    !hasIncompleteCta &&
    !previewError &&
    quota?.canSendBulk !== false;

  return (
    <div className="card admin-stack-md admin-email-preview-card">
      <div className="admin-row-between" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <h3 className="admin-panel-title" style={{ margin: 0 }}>
          3. Xem trước &amp; Gửi
        </h3>
        <div className="admin-row-gap-sm">
          <button
            type="button"
            className={`btn btn-sm ${viewport === 'desktop' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewport('desktop')}
            title="Xem dạng máy tính"
          >
            <Monitor size={14} />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewport === 'mobile' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewport('mobile')}
            title="Xem dạng điện thoại"
          >
            <Smartphone size={14} />
            <span>Mobile</span>
          </button>
        </div>
      </div>

      {previewError && (
        <div className="admin-danger-box admin-row-gap-sm" style={{ fontSize: '0.85rem' }}>
          <AlertTriangle size={16} />
          <span>{previewError}</span>
        </div>
      )}

      {hasIncompleteCta && (
        <div className="admin-warning-box admin-row-gap-sm" style={{ fontSize: '0.85rem' }}>
          <AlertTriangle size={16} />
          <span>
            Nút CTA đang thiếu {cleanCtaLabel ? 'đường dẫn (https://...)' : 'nhãn nút'}. Hãy nhập
            đủ cả hai hoặc xóa trống nếu không dùng nút CTA.
          </span>
        </div>
      )}

      {preview.subject && (
        <div className="admin-subcard" style={{ fontSize: '0.85rem' }}>
          <span className="admin-cell-sub">Tiêu đề hiển thị: </span>
          <strong>{preview.subject}</strong>
        </div>
      )}

      <div className={`admin-email-iframe-shell is-${viewport}`}>
        {preview.html ? (
          <iframe
            sandbox=""
            srcDoc={preview.html}
            title="Xem trước nội dung email"
            className="admin-email-iframe"
          />
        ) : (
          <div className="admin-email-iframe-empty">
            {loadingPreview
              ? 'Đang tạo bản xem trước...'
              : 'Nhập tiêu đề và nội dung email để xem trước giao diện thực tế.'}
          </div>
        )}
      </div>

      <div className="admin-subcard admin-stack-sm">
        <div className="form-label" style={{ margin: 0 }}>
          Gửi bản thử kiểm tra (gắn tiền tố [TEST], tối đa 5 lần / 5 phút)
        </div>
        <div className="admin-row-gap-sm">
          <input
            type="email"
            className="form-control"
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="Email nhận bản thử..."
          />
          <button
            type="button"
            className="btn btn-secondary"
            disabled={sendingTest || Boolean(previewError)}
            onClick={handleSendTest}
          >
            <FlaskConical size={15} />
            <span>{sendingTest ? 'Đang gửi...' : 'Gửi thử'}</span>
          </button>
        </div>
        {testError && <div className="admin-text-danger" style={{ fontSize: '0.8125rem' }}>{testError}</div>}
      </div>

      <div className="admin-row-between" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <div className="admin-cell-sub admin-tabular-nums">
          Người nhận hợp lệ: <strong>{recipientTotal}</strong>
          {quota && ` · Hạn mức chiến dịch còn lại hôm nay: ${quota.remainingBulk}`}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canLaunchCampaign}
          onClick={onOpenConfirmSend}
        >
          <Send size={15} />
          <span>Xác nhận &amp; Gửi chiến dịch</span>
        </button>
      </div>
    </div>
  );
}
