import { useCallback, useEffect, useState } from 'react';
import { Mail, Send, ShieldCheck, Layers } from 'lucide-react';
import adminEmailsApi from '../api/emails.api';
import { AdminPageHeader, AdminSummaryCards, GlobalAlert } from '../../../shared/components';
import { PERMISSIONS } from '../../../shared/constants/permission-keys';
import { usePermission } from '../../../shared/hooks/usePermission';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { parseAdminError } from '../../../shared/lib/error-handler';
import { DEFAULT_ORDER_STATUSES } from '../constants/emailsConstants';
import RecipientSelector from '../components/RecipientSelector';
import EmailEditor from '../components/EmailEditor';
import EmailPreviewPane from '../components/EmailPreviewPane';
import CampaignConfirmModal from '../components/CampaignConfirmModal';
import CampaignHistoryTab from '../components/CampaignHistoryTab';
import DeliveryLogsTab from '../components/DeliveryLogsTab';
import NewsletterSubscribersTab from '../components/NewsletterSubscribersTab';

function createInitialForm() {
  return {
    title: '',
    subject: '',
    bodySource: '',
    themeColor: '#ea580c',
    ctaLabel: '',
    ctaUrl: '',
    replyTo: '',
  };
}

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `camp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Trang Quản lý & Gửi Email (MVP — Phase 4)
 * Đường dẫn: `/admin/emails` (nhóm Website & Hệ thống)
 */
export default function EmailManagementPage() {
  const { user, hasPerm } = usePermission();
  const { showSuccess, showError } = useAdminFeedback();

  const canSendManual = hasPerm(PERMISSIONS.EMAIL_SEND_MANUAL);
  const hasBulkPermission = hasPerm(PERMISSIONS.EMAIL_SEND_BULK);

  const [activeTab, setActiveTab] = useState(canSendManual ? 'compose' : 'campaigns');
  const [quota, setQuota] = useState(null);
  const [loadingQuota, setLoadingQuota] = useState(true);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // Composer state
  const [sourceType, setSourceType] = useState('manual');
  const [manualEmails, setManualEmails] = useState('');
  const [filterCriteria, setFilterCriteria] = useState({
    tourId: '',
    departureId: '',
    orderStatuses: DEFAULT_ORDER_STATUSES,
    search: '',
  });
  const [excludedRefs, setExcludedRefs] = useState([]);
  const [selectionMode, setSelectionMode] = useState('all'); // 'all' | 'selected'
  const [selectedRefs, setSelectedRefs] = useState([]);
  const [recipientSummary, setRecipientSummary] = useState(null);
  const [form, setForm] = useState(createInitialForm);

  // Confirm modal state
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingIdempotencyKey, setPendingIdempotencyKey] = useState('');

  const loadQuota = useCallback(async () => {
    setLoadingQuota(true);
    try {
      const res = await adminEmailsApi.getQuota();
      setQuota(res?.data || null);
    } catch {
      // Giữ trạng thái hiện tại nếu lỗi tạm thời
    } finally {
      setLoadingQuota(false);
    }
  }, []);

  useEffect(() => {
    loadQuota();
  }, [loadQuota]);

  const handleFormPatch = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      themeColor: preset.themeColor || prev.themeColor,
      subject: preset.subject,
      bodySource: preset.bodySource,
      ctaLabel: preset.ctaLabel || '',
      ctaUrl: preset.ctaUrl || '',
    }));
  };

  const handleOpenConfirm = () => {
    setPendingIdempotencyKey(generateIdempotencyKey());
    setShowConfirm(true);
  };

  const handleComposeForSubscribers = ({ mode = 'all', emails = [] } = {}) => {
    setSourceType('newsletter_subscribers');
    setFilterCriteria((prev) => ({ ...prev, search: '' }));
    setExcludedRefs([]);
    if (mode === 'selected') {
      const uniqueEmails = Array.from(
        new Set(emails.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))
      );
      setSelectionMode('selected');
      setSelectedRefs(uniqueEmails);
    } else {
      setSelectionMode('all');
      setSelectedRefs([]);
    }
    setActiveTab('compose');
  };

  const handleCreateCampaign = async () => {
    setSubmitting(true);
    try {
      const res = await adminEmailsApi.createCampaign({
        title: form.title.trim(),
        sourceType,
        manualEmails,
        filterCriteria,
        excludedRefs,
        selectionMode,
        selectedRefs,
        subject: form.subject.trim(),
        bodySource: form.bodySource,
        themeColor: form.themeColor,
        ctaLabel: form.ctaLabel.trim(),
        ctaUrl: form.ctaUrl.trim(),
        replyTo: form.replyTo.trim(),
        idempotencyKey: pendingIdempotencyKey,
      });

      const created = res?.data?.campaign;
      showSuccess(
        `Đã đưa chiến dịch "${created?.title || form.title.trim()}" vào hàng đợi gửi (${
          created?.stats?.total || recipientSummary?.total || 0
        } email).`
      );
      setShowConfirm(false);
      setForm(createInitialForm());
      setManualEmails('');
      setExcludedRefs([]);
      setSelectionMode('all');
      setSelectedRefs([]);
      setRecipientSummary(null);
      setActiveTab('campaigns');
      setRefreshSignal((n) => n + 1);
      loadQuota();
    } catch (err) {
      showError(parseAdminError(err, 'Không thể tạo chiến dịch gửi email.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const summaryCards = [
    {
      key: 'sent-today',
      label: 'Tổng email đã gửi hôm nay',
      value: quota ? `${quota.sentToday} / ${quota.dailyLimit}` : null,
      subtext: quota ? `Còn lại trong ngày: ${quota.remainingDaily}` : 'Theo ngày Việt Nam (UTC+7)',
      icon: Mail,
      tone: 'primary',
    },
    {
      key: 'bulk-remaining',
      label: 'Hạn mức chiến dịch còn lại',
      value: quota ? `${quota.remainingBulk} / ${quota.bulkDailyCap}` : null,
      subtext: quota ? `Đã dùng chiến dịch: ${quota.bulkSentToday}` : 'Làn gửi hàng loạt',
      icon: Send,
      tone: quota?.canSendBulk === false ? 'danger' : 'success',
    },
    {
      key: 'transactional-reserve',
      label: 'Hạn mức bảo vệ OTP / Đơn hàng',
      value: quota ? quota.reservedForTransactional : null,
      subtext: quota
        ? `Giao dịch hôm nay: ${quota.transactionalSentToday} email`
        : 'Không bị chiến dịch chiếm dụng',
      icon: ShieldCheck,
      tone: 'info',
    },
    {
      key: 'active-campaigns',
      label: 'Chiến dịch đang chạy',
      value: quota
        ? (quota.activeCampaigns?.queued || 0) + (quota.activeCampaigns?.processing || 0)
        : null,
      subtext:
        quota?.activeCampaigns?.pausedQuota > 0
          ? `Tạm dừng do hạn mức: ${quota.activeCampaigns.pausedQuota}`
          : 'Hàng đợi xử lý nền mỗi 10 giây',
      icon: Layers,
      tone: quota?.activeCampaigns?.pausedQuota > 0 ? 'warning' : 'neutral',
    },
  ];

  return (
    <div className="admin-stack-lg">
      <AdminPageHeader
        title="Quản lý Email"
        subtitle="Soạn thảo, xem trước và gửi thông báo vận hành, giới thiệu tour mới hoặc mã giảm giá; quản lý danh sách đăng ký nhận tin và nhật ký gửi."
      />

      <AdminSummaryCards items={summaryCards} columns={4} loading={loadingQuota} />

      {quota && !quota.canSendBulk && (
        <GlobalAlert
          variant="warning"
          message="Đã chạm trần hạn mức gửi chiến dịch trong ngày. Hệ thống giữ lại phần hạn mức còn lại để đảm bảo email OTP và đơn hàng luôn gửi được."
        />
      )}

      <div className="admin-tabs" role="tablist" aria-label="Các mục quản lý Email">
        {canSendManual && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'compose'}
            className={`admin-tab-btn ${activeTab === 'compose' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('compose')}
          >
            Soạn &amp; Gửi Email
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'campaigns'}
          className={`admin-tab-btn ${activeTab === 'campaigns' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('campaigns')}
        >
          Lịch sử chiến dịch
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'logs'}
          className={`admin-tab-btn ${activeTab === 'logs' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          Nhật ký gửi (Logs)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'subscribers'}
          className={`admin-tab-btn ${activeTab === 'subscribers' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('subscribers')}
        >
          Đăng ký nhận tin
        </button>
      </div>

      {activeTab === 'compose' && canSendManual && (
        <div className="admin-email-composer-grid">
          <div className="admin-stack-md">
            <RecipientSelector
              sourceType={sourceType}
              onSourceTypeChange={setSourceType}
              manualEmails={manualEmails}
              onManualEmailsChange={setManualEmails}
              filterCriteria={filterCriteria}
              onFilterCriteriaChange={setFilterCriteria}
              excludedRefs={excludedRefs}
              onExcludedRefsChange={setExcludedRefs}
              selectionMode={selectionMode}
              onSelectionModeChange={setSelectionMode}
              selectedRefs={selectedRefs}
              onSelectedRefsChange={setSelectedRefs}
              onPreviewSummaryChange={setRecipientSummary}
            />

            <EmailEditor
              sourceType={sourceType}
              form={form}
              onChange={handleFormPatch}
              onApplyPreset={handleApplyPreset}
            />
          </div>

          <div className="admin-email-preview-col">
            <EmailPreviewPane
              sourceType={sourceType}
              form={form}
              defaultTestEmail={user?.email || ''}
              recipientTotal={recipientSummary?.total || 0}
              quota={quota}
              onSendTestSuccess={(email) => {
                showSuccess(`Đã gửi email thử nghiệm [TEST] đến ${email}.`);
                loadQuota();
                setRefreshSignal((n) => n + 1);
              }}
              onOpenConfirmSend={handleOpenConfirm}
            />
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <CampaignHistoryTab refreshSignal={refreshSignal} onQuotaChanged={loadQuota} />
      )}

      {activeTab === 'logs' && <DeliveryLogsTab refreshSignal={refreshSignal} />}

      {activeTab === 'subscribers' && (
        <NewsletterSubscribersTab
          refreshSignal={refreshSignal}
          canSendManual={canSendManual}
          onComposeForSubscribers={handleComposeForSubscribers}
        />
      )}

      <CampaignConfirmModal
        show={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleCreateCampaign}
        loading={submitting}
        title={form.title.trim()}
        subject={form.subject.trim()}
        sourceType={sourceType}
        selectionMode={selectionMode}
        recipientTotal={recipientSummary?.total || 0}
        quota={quota}
        hasBulkPermission={hasBulkPermission}
      />
    </div>
  );
}
