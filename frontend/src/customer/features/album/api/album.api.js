import env from '../../../../config/env';
import axiosClient from '../../../shared/lib/api-client';
import { getCustomerToken } from '../../../shared/constants/storageKeys';

/**
 * Lấy danh sách thiệp điện tử đã phát hành của khách hàng hiện tại
 */
export const getMyCards = (params = {}) =>
  axiosClient.get('/souvenirs/my-cards', { params });

/**
 * Lấy chi tiết thiệp kỷ niệm (theo ID hoặc public_code) và danh sách ảnh gắn riêng cho khách
 */
export const getMyCardDetail = (identifier) =>
  axiosClient.get(`/souvenirs/my-cards/${identifier}`);

/**
 * Lấy link tải 1 ảnh cá nhân (đã được gắn riêng cho khách — CRIT-04)
 */
export const getPhotoDownload = (photoId) =>
  axiosClient.get(`/souvenirs/photos/${photoId}/download`);

/**
 * Tải toàn bộ ảnh cá nhân của thiệp dạng tệp nén ZIP (CRIT-04 / Q1)
 */
export const downloadPersonalAlbumZip = async (identifier) => {
  const token = getCustomerToken();
  const response = await fetch(`${env.API_URL}/souvenirs/my-cards/${identifier}/download-album`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    let errMsg = 'Không thể tải tệp nén ZIP của bộ ảnh cá nhân';
    try {
      const payload = await response.json();
      if (payload?.message) errMsg = payload.message;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(errMsg);
  }

  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `TourGo_Anh_Ca_Nhan_${identifier}.zip`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
};
