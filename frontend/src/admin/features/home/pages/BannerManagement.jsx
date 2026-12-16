import { useState, useEffect, useCallback, useMemo } from 'react';
import { Plus, RefreshCw, Home, Tag, Newspaper } from 'lucide-react';
import homeApi from '../api/home.api';
import { parseAdminError } from '../../../shared/lib/error-handler';
import { useAdminFeedback } from '../../../shared/hooks/useAdminFeedback';
import { AdminPageHeader, AdminSummaryCards } from '../../../shared/components';
import HomeBannersTab from '../components/HomeBannersTab';
import SinglePageBannerTab from '../components/SinglePageBannerTab';

const MAX_HOME_BANNERS = 8;

const BANNER_TABS = [
  { key: 'home', label: 'Trang chủ (Nhiều ảnh)' },
  { key: 'promotions', label: 'Ưu đãi / Khuyến mãi (1 ảnh)' },
  { key: 'news', label: 'Tin tức (1 ảnh)' },
];

const SINGLE_PAGE_CONFIGS = {
  promotions: {
    key: 'promotions',
    label: 'Trang Ưu đãi / Khuyến mãi',
    title: 'Banner Trang Ưu đãi / Khuyến mãi',
    route: '/uu-dai, /khuyen-mai',
    previewTitle: 'Chương trình ưu đãi đặc biệt',
    previewSubtitle: 'Hiển thị ở đầu trang Ưu đãi / Khuyến mãi',
  },
  news: {
    key: 'news',
    label: 'Trang Tin tức',
    title: 'Banner Trang Tin tức',
    route: '/tin-tuc',
    previewTitle: 'Khám phá & trải nghiệm cùng TourGo',
    previewSubtitle: 'Hiển thị ở đầu trang Tin tức du lịch',
  },
};

/**
 * BannerManagement — Quản lý Banner đầu trang website khách hàng theo từng trang.
 * - Trang chủ: Carousel nhiều ảnh (tối đa 8 ảnh)
 * - Trang Ưu đãi / Khuyến mãi: 1 ảnh banner
 * - Trang Tin tức: 1 ảnh banner
 */
function BannerManagement() {
  const { showWarning } = useAdminFeedback();

  const [activeTab, setActiveTab] = useState('home');

  const [homeBanners, setHomeBanners] = useState([]);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState(null);
  const [homeModalState, setHomeModalState] = useState({ open: false, banner: null, nonce: 0 });

  const [pageBanners, setPageBanners] = useState([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  const fetchHomeBanners = useCallback(async () => {
    try {
      setHomeLoading(true);
      setHomeError(null);
      const res = await homeApi.getBanners();
      setHomeBanners(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setHomeError(parseAdminError(err, 'Không thể tải danh sách ảnh banner trang chủ'));
    } finally {
      setHomeLoading(false);
    }
  }, []);

  const fetchPageBanners = useCallback(async () => {
    try {
      setPageLoading(true);
      setPageError(null);
      const res = await homeApi.getPageBanners();
      setPageBanners(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setPageError(parseAdminError(err, 'Không thể tải cấu hình banner các trang'));
    } finally {
      setPageLoading(false);
    }
  }, []);

  const fetchAll = useCallback(() => {
    fetchHomeBanners();
    fetchPageBanners();
  }, [fetchHomeBanners, fetchPageBanners]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const pageBannersByKey = useMemo(() => {
    const map = {};
    for (const item of pageBanners) {
      if (item?.page_key) map[item.page_key] = item;
    }
    return map;
  }, [pageBanners]);

  const handleOpenCreateHomeModal = () => {
    if (homeBanners.length >= MAX_HOME_BANNERS) {
      showWarning(`Hệ thống chỉ cho phép tối đa ${MAX_HOME_BANNERS} ảnh banner trang chủ.`);
      return;
    }
    setHomeModalState((prev) => ({ open: true, banner: null, nonce: prev.nonce + 1 }));
  };

  const handleOpenEditHomeModal = (banner) => {
    setHomeModalState((prev) => ({ open: true, banner, nonce: prev.nonce + 1 }));
  };

  const handleCloseHomeModal = () => {
    setHomeModalState((prev) => ({ ...prev, open: false, banner: null }));
  };

  const activeHomeCount = homeBanners.filter((b) => b.is_active !== false).length;
  const promoBanner = pageBannersByKey.promotions || null;
  const newsBanner = pageBannersByKey.news || null;
  const isRefreshing = activeTab === 'home' ? homeLoading : pageLoading;

  const describeSingleStatus = (banner) => {
    if (!banner) return 'Mặc định';
    return banner.is_active ? 'Đang bật' : 'Đang ẩn';
  };

  return (
    <div>
      <AdminPageHeader
        title="Quản lý Banner"
        subtitle="Phân chia quản lý banner đầu trang cho Trang chủ (nhiều ảnh) và từng trang nội dung (1 ảnh/trang)"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={fetchAll}
              disabled={isRefreshing}
              title="Làm mới danh sách"
            >
              <RefreshCw size={16} className={isRefreshing ? 'spinning' : ''} aria-hidden="true" />
              <span>Làm mới</span>
            </button>
            {activeTab === 'home' && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenCreateHomeModal}
                disabled={homeBanners.length >= MAX_HOME_BANNERS}
                title={
                  homeBanners.length >= MAX_HOME_BANNERS
                    ? `Đã đạt giới hạn tối đa ${MAX_HOME_BANNERS} ảnh`
                    : 'Thêm ảnh banner trang chủ mới'
                }
              >
                <Plus size={18} aria-hidden="true" />
                <span>
                  Thêm Ảnh ({homeBanners.length}/{MAX_HOME_BANNERS})
                </span>
              </button>
            )}
          </>
        }
      />

      <AdminSummaryCards
        columns={3}
        loading={homeLoading && pageLoading}
        items={[
          {
            key: 'home',
            label: 'Banner Trang chủ',
            value: `${homeBanners.length}/${MAX_HOME_BANNERS}`,
            subtext: `${activeHomeCount} ảnh đang hiển thị (Carousel nhiều ảnh)`,
            icon: Home,
            tone: 'primary',
            active: activeTab === 'home',
            onClick: () => setActiveTab('home'),
          },
          {
            key: 'promotions',
            label: 'Banner Ưu đãi / Khuyến mãi',
            value: describeSingleStatus(promoBanner),
            subtext: promoBanner ? 'Đã tải lên 1 ảnh tùy chỉnh' : 'Chưa tải ảnh (dùng ảnh mặc định)',
            icon: Tag,
            tone: promoBanner?.is_active ? 'success' : 'info',
            active: activeTab === 'promotions',
            onClick: () => setActiveTab('promotions'),
          },
          {
            key: 'news',
            label: 'Banner Trang Tin tức',
            value: describeSingleStatus(newsBanner),
            subtext: newsBanner ? 'Đã tải lên 1 ảnh tùy chỉnh' : 'Chưa tải ảnh (dùng ảnh mặc định)',
            icon: Newspaper,
            tone: newsBanner?.is_active ? 'success' : 'accent',
            active: activeTab === 'news',
            onClick: () => setActiveTab('news'),
          },
        ]}
      />

      <div className="admin-tabs" role="tablist" aria-label="Phân trang quản lý banner">
        {BANNER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`admin-tab-btn ${activeTab === tab.key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'home' && (
        <HomeBannersTab
          banners={homeBanners}
          loading={homeLoading}
          error={homeError}
          onRetry={fetchHomeBanners}
          onChanged={fetchHomeBanners}
          modalState={homeModalState}
          onOpenEdit={handleOpenEditHomeModal}
          onCloseModal={handleCloseHomeModal}
        />
      )}

      {activeTab !== 'home' && SINGLE_PAGE_CONFIGS[activeTab] && (
        <SinglePageBannerTab
          key={`${activeTab}-${pageBannersByKey[activeTab]?._id || 'empty'}-${pageBannersByKey[activeTab]?.updated_at || ''}`}
          pageConfig={SINGLE_PAGE_CONFIGS[activeTab]}
          banner={pageBannersByKey[activeTab] || null}
          loading={pageLoading}
          error={pageError}
          onRetry={fetchPageBanners}
          onChanged={fetchPageBanners}
        />
      )}
    </div>
  );
}

export default BannerManagement;
