const guideService = require('../services/guide.service');
const ApiResponse = require('../../../common/utils/api-response');
const asyncHandler = require('../../../common/utils/async-handler');

class AdminGuidesController {
  listGuides = asyncHandler(async (req, res) => {
    const items = await guideService.listGuides(req.query);
    return ApiResponse.success(res, 200, 'Lấy danh sách Hướng dẫn viên thành công', items);
  });

  updateGuideProfile = asyncHandler(async (req, res) => {
    const { is_tour_guide, guide_profile } = req.body;
    const guide = await guideService.updateGuideProfile({
      actor: req.user,
      userId: req.params.userId,
      is_tour_guide,
      guide_profile,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Cập nhật hồ sơ Hướng dẫn viên thành công', guide);
  });

  assignGuidesByDeparture = asyncHandler(async (req, res) => {
    const { guides, reason } = req.body;
    const journey = await guideService.assignGuidesToTrip({
      actor: req.user,
      departureId: req.params.id,
      guides,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Phân công Hướng dẫn viên cho chuyến đi thành công', journey);
  });

  assignGuidesByJourney = asyncHandler(async (req, res) => {
    const { guides, reason } = req.body;
    const journey = await guideService.assignGuidesToTrip({
      actor: req.user,
      journeyId: req.params.journeyId,
      guides,
      reason,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return ApiResponse.success(res, 200, 'Phân công Hướng dẫn viên cho hành trình thành công', journey);
  });
}

module.exports = new AdminGuidesController();
