const express = require('express');
const router = express.Router();
const { authenticate } = require('../../../common/middlewares/auth.middleware');
const customerAlbumsController = require('../controllers/customer-albums.controller');

router.use(authenticate);

// Danh sách thiệp đã phát hành của khách hàng
router.get('/my-cards', customerAlbumsController.getMyCards);

// Chi tiết thiệp (tìm theo public_code hoặc cardId)
router.get('/my-cards/:identifier', customerAlbumsController.getMyCardDetail);

// Danh sách ảnh cá nhân gắn riêng cho thiệp (CRIT-04 / Q1: không trả ảnh chung SHARED)
router.get('/my-cards/:identifier/album', customerAlbumsController.getMyCardPersonalAlbum);

// Tải 1 ảnh (chỉ cho phép ảnh được gắn riêng cho khách — CRIT-04)
router.get('/photos/:photoId/download', customerAlbumsController.downloadSinglePhoto);

// Tải toàn bộ ảnh cá nhân của thiệp (ZIP Streaming — giữ cả 2 đường dẫn tương thích)
router.get('/my-cards/:identifier/download-album', customerAlbumsController.downloadAlbumZip);
router.get('/my-cards/:identifier/download-zip', customerAlbumsController.downloadAlbumZip);

module.exports = router;
