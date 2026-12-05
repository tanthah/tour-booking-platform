const TourJourney = require('../models/tourJourney.model');
const permissionService = require('../../authorization/services/permission.service');
const { PERMISSIONS } = require('../../../common/constants/permission-keys');
const { AUTH_ERROR_CODES } = require('../../authorization/constants/errorCodes');
const ApiResponse = require('../../../common/utils/api-response');

/**
 * Middleware ngữ cảnh GĐ10: Kiểm tra quyền Trưởng đoàn tạm thời (LEAD) của đúng chuyến đi (FR-GD-05, BR-16, TC-32).
 * Di chuyển từ `modules/authorization/middlewares/` về `modules/journeys/middlewares/` để phá vòng lặp phụ thuộc (MED-01).
 * Admin hoặc người có quyền `journey.admin` được miễn.
 */
const requireTourLead = async (req, res, next) => {
  try {
    if (!req.user) {
      return ApiResponse.error(res, 401, 'Bạn chưa đăng nhập.');
    }

    const isAdmin = await permissionService.isAdmin(req.user);
    if (isAdmin || (await permissionService.hasPermission(req.user, PERMISSIONS.JOURNEY_ADMIN))) {
      return next();
    }

    let journey = req.journey;
    if (!journey) {
      const journeyId = req.params.journeyId || req.params.id;
      if (!journeyId) {
        return ApiResponse.error(res, 400, 'Thiếu mã hành trình để kiểm tra quyền Trưởng đoàn.');
      }
      journey = await TourJourney.findOne({ _id: journeyId, deleted_at: null }).lean();
      if (!journey) {
        return ApiResponse.error(res, 404, 'Hành trình không tồn tại.');
      }
      req.journey = journey;
    }

    const userIdStr = req.user._id.toString();
    const assigned = Array.isArray(journey.assigned_guides) ? journey.assigned_guides : [];
    const isLead = assigned.some((g) => {
      const gId = g.guide_id?._id ? g.guide_id._id.toString() : g.guide_id?.toString();
      return gId === userIdStr && g.tour_role === 'LEAD';
    });

    if (!isLead) {
      return ApiResponse.error(
        res,
        403,
        'Bạn không phải Trưởng đoàn tạm thời (LEAD) của chuyến đi này.',
        [],
        { code: AUTH_ERROR_CODES.NOT_TOUR_LEAD }
      );
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = requireTourLead;
