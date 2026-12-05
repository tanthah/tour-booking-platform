const https = require('https');
const http = require('http');
const asyncHandler = require('../../../common/utils/async-handler');
const ApiResponse = require('../../../common/utils/api-response');
const customerAlbumService = require('../services/customer-album.service');
const { createHttpError } = require('../services/albums.helper');

function fetchRemoteStream(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client
      .get(url, (response) => {
        if (response.statusCode === 200) {
          resolve(response);
        } else {
          reject(new Error(`Tải ảnh thất bại: status ${response.statusCode}`));
        }
      })
      .on('error', reject);
  });
}

const getMyCards = asyncHandler(async (req, res) => {
  const result = await customerAlbumService.getMyCards(req.user._id, req.query);
  return ApiResponse.success(res, 200, 'Lấy danh sách thiệp kỷ niệm thành công', result);
});

const getMyCardDetail = asyncHandler(async (req, res) => {
  const result = await customerAlbumService.getMyCardDetail(req.params.identifier, req.user._id);
  return ApiResponse.success(res, 200, 'Lấy chi tiết thiệp kỷ niệm thành công', result);
});

const getMyCardPersonalAlbum = asyncHandler(async (req, res) => {
  const result = await customerAlbumService.getMyCardPersonalAlbum(
    req.params.identifier,
    req.user._id,
    req.query
  );
  return ApiResponse.success(res, 200, 'Lấy danh sách ảnh cá nhân của thiệp thành công', result);
});

const downloadSinglePhoto = asyncHandler(async (req, res) => {
  const result = await customerAlbumService.getPhotoDownload(req.params.photoId, req.user._id);
  return ApiResponse.success(res, 200, 'Tạo liên kết tải ảnh thành công', result);
});

/**
 * Tải toàn bộ ảnh cá nhân gắn cho khách dưới dạng ZIP Streaming (MED-01: stream tại controller, CRIT-04: chỉ nén ảnh riêng)
 */
const downloadAlbumZip = asyncHandler(async (req, res) => {
  let archiver;
  try {
    archiver = require('archiver');
  } catch (e) {
    throw createHttpError(500, 'Module nén ZIP chưa sẵn sàng trên máy chủ');
  }

  const { zipFilename, photos } = await customerAlbumService.prepareAlbumZipData(
    req.params.identifier,
    req.user._id
  );

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);

  const archive = archiver('zip', { zlib: { level: 6 } });
  archive.pipe(res);

  archive.on('error', (err) => {
    console.error('[CustomerAlbumsController] Lỗi khi nén ZIP:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Lỗi nén tệp' });
    }
  });

  for (const photo of photos) {
    try {
      const stream = await fetchRemoteStream(photo.url);
      archive.append(stream, { name: photo.entryName });
    } catch (streamErr) {
      console.warn(`[CustomerAlbumsController] Bỏ qua ảnh ${photo._id} do lỗi mạng:`, streamErr.message);
    }
  }

  await archive.finalize();
});

module.exports = {
  getMyCards,
  getMyCardDetail,
  getMyCardPersonalAlbum,
  downloadSinglePhoto,
  downloadAlbumZip,
};
