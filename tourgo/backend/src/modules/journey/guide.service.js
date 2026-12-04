const User = require('../user/user.model');
const Role = require('../authorization/models/role.model');
const TourJourney = require('./tourJourney.model');
const auditLogService = require('../audit/auditLog.service');
const { AUTH_ERROR_CODES, createAuthError } = require('../authorization/constants/errorCodes');

class GuideService {
  /**
   * Danh sách Hướng dẫn viên (is_tour_guide = true) — lọc theo ngôn ngữ, trạng thái sẵn sàng, từ khóa (FR-GD-02)
   */
  async listGuides({ search = '', language = '', is_available, include_candidates = false } = {}) {
    const customerRole = await Role.findOne({ code: 'customer' }).lean();
    const filter = { deleted_at: null, status: 'ACTIVE' };

    if (customerRole) {
      filter.role_id = { $ne: customerRole._id };
    }

    if (!(include_candidates === true || include_candidates === 'true')) {
      filter.is_tour_guide = true;
    }

    if (language && language.trim()) {
      filter['guide_profile.languages'] = new RegExp(language.trim(), 'i');
    }

    if (is_available !== undefined && is_available !== '') {
      filter['guide_profile.is_available'] = is_available === true || is_available === 'true';
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { full_name: regex },
        { email: regex },
        { phone: regex },
        { 'guide_profile.license_number': regex },
      ];
    }

    const guides = await User.find(filter)
      .populate('department_id', 'code name')
      .select('-password_hash')
      .sort({ is_tour_guide: -1, full_name: 1 })
      .lean();

    // Đếm số chuyến đang phụ trách để tránh trùng lịch
    const guideIds = guides.map((g) => g._id);
    const activeJourneys = await TourJourney.find({
      deleted_at: null,
      status: { $in: ['NOT_STARTED', 'IN_PROGRESS'] },
      $or: [{ guide_id: { $in: guideIds } }, { 'assigned_guides.guide_id': { $in: guideIds } }],
    })
      .select('_id departure_id status guide_id assigned_guides')
      .lean();

    const journeyMap = {};
    for (const j of activeJourneys) {
      const ids = new Set();
      if (j.guide_id) ids.add(j.guide_id.toString());
      (j.assigned_guides || []).forEach((ag) => {
        if (ag.guide_id) ids.add(ag.guide_id.toString());
      });
      ids.forEach((uid) => {
        if (!journeyMap[uid]) journeyMap[uid] = [];
        journeyMap[uid].push({ journey_id: j._id, departure_id: j.departure_id, status: j.status });
      });
    }

    return guides.map((g) => ({
      ...g,
      active_journeys: journeyMap[g._id.toString()] || [],
    }));
  }

  /**
   * Cập nhật cờ is_tour_guide và guide_profile cho nhân viên (FR-GD-01)
   */
  async updateGuideProfile({ actor, userId, is_tour_guide, guide_profile = {}, ip = '', userAgent = '' }) {
    const user = await User.findOne({ _id: userId, deleted_at: null }).populate('role_id');
    if (!user) {
      throw createAuthError(404, 'NOT_FOUND', 'Nhân viên không tồn tại');
    }
    if (user.role_id?.code === 'customer') {
      throw createAuthError(400, 'INVALID_TARGET', 'Chỉ có thể gắn hồ sơ Hướng dẫn viên cho tài khoản nhân sự');
    }

    const oldVal = { is_tour_guide: user.is_tour_guide, guide_profile: user.guide_profile };

    if (is_tour_guide !== undefined) {
      user.is_tour_guide = Boolean(is_tour_guide);
    }
    if (guide_profile && typeof guide_profile === 'object') {
      user.guide_profile = {
        license_number:
          guide_profile.license_number !== undefined
            ? String(guide_profile.license_number).trim()
            : user.guide_profile?.license_number || '',
        languages: Array.isArray(guide_profile.languages)
          ? guide_profile.languages.map((l) => String(l).trim()).filter(Boolean)
          : user.guide_profile?.languages || [],
        specialties: Array.isArray(guide_profile.specialties)
          ? guide_profile.specialties.map((s) => String(s).trim()).filter(Boolean)
          : user.guide_profile?.specialties || [],
        is_available:
          guide_profile.is_available !== undefined
            ? Boolean(guide_profile.is_available)
            : user.guide_profile?.is_available ?? true,
      };
    }

    await user.save();

    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: user._id,
      department_id: user.department_id || null,
      action: 'UPDATE_GUIDE_PROFILE',
      resource: 'User',
      old_value: oldVal,
      new_value: { is_tour_guide: user.is_tour_guide, guide_profile: user.guide_profile },
      reason: 'Cập nhật hồ sơ Hướng dẫn viên',
      ip_address: ip,
      user_agent: userAgent,
    });

    return await User.findById(user._id)
      .populate('department_id', 'code name')
      .select('-password_hash')
      .lean();
  }

  /**
   * Phân công danh sách nhiều HDV cho một chuyến (theo departureId hoặc journeyId) và chọn tối đa 1 LEAD (FR-GD-03, FR-GD-04, BR-16, TC-31)
   */
  async assignGuidesToTrip({
    actor,
    departureId = null,
    journeyId = null,
    guides = [],
    reason = '',
    ip = '',
    userAgent = '',
  }) {
    if (!Array.isArray(guides)) {
      throw createAuthError(400, 'VALIDATION_ERROR', 'Danh sách phân công guides phải là mảng');
    }

    const query = { deleted_at: null };
    if (journeyId) query._id = journeyId;
    else if (departureId) query.departure_id = departureId;
    else throw createAuthError(400, 'VALIDATION_ERROR', 'Thiếu journeyId hoặc departureId');

    const journey = await TourJourney.findOne(query);
    if (!journey) {
      throw createAuthError(404, 'NOT_FOUND', 'Không tìm thấy hành trình cho đợt khởi hành này');
    }

    // Kiểm tra trùng guide_id và đếm số LEAD (BR-16, TC-31)
    const seen = new Set();
    let leadCount = 0;
    let newLeadId = null;

    for (const item of guides) {
      const gId = item?.guide_id?.toString();
      if (!gId) {
        throw createAuthError(400, 'VALIDATION_ERROR', 'Mỗi phần tử phân công phải có guide_id hợp lệ');
      }
      if (seen.has(gId)) {
        throw createAuthError(400, 'DUPLICATE_GUIDE', `Hướng dẫn viên ${gId} bị trùng trong danh sách phân công`);
      }
      seen.add(gId);

      const role = item.tour_role === 'LEAD' ? 'LEAD' : 'GUIDE';
      if (role === 'LEAD') {
        leadCount += 1;
        newLeadId = gId;
      }
    }

    if (leadCount > 1) {
      throw createAuthError(
        422,
        AUTH_ERROR_CODES.MULTIPLE_TOUR_LEADS,
        'Mỗi chuyến đi chỉ được chỉ định tối đa 1 Hướng dẫn viên làm Trưởng đoàn tạm thời (LEAD) (BR-16)'
      );
    }

    // Xác thực các user tồn tại và đang hoạt động
    if (seen.size > 0) {
      const validUsers = await User.find({
        _id: { $in: Array.from(seen) },
        deleted_at: null,
        status: 'ACTIVE',
      })
        .select('_id is_tour_guide')
        .lean();

      if (validUsers.length !== seen.size) {
        throw createAuthError(400, 'INVALID_GUIDE', 'Một hoặc nhiều Hướng dẫn viên không tồn tại hoặc đã bị khóa');
      }
    }

    const oldAssigned = (journey.assigned_guides || []).map((g) => ({
      guide_id: g.guide_id?.toString(),
      tour_role: g.tour_role,
    }));
    const oldLead = oldAssigned.find((g) => g.tour_role === 'LEAD')?.guide_id || journey.guide_id?.toString() || null;

    const now = new Date();
    journey.assigned_guides = guides.map((item) => ({
      guide_id: item.guide_id,
      tour_role: item.tour_role === 'LEAD' ? 'LEAD' : 'GUIDE',
      assigned_by: actor._id,
      assigned_at: now,
      note: (item.note || '').trim(),
    }));

    // Đồng bộ guide_id cũ với Trưởng đoàn (hoặc HDV đầu tiên nếu chưa chọn LEAD) để tương thích ngược
    journey.guide_id = newLeadId || (guides[0]?.guide_id ?? null);
    journey.version = (journey.version || 0) + 1;
    await journey.save();

    const leadChanged = oldLead !== newLeadId;
    await auditLogService.log({
      actor_user_id: actor._id,
      target_user_id: newLeadId || null,
      department_id: actor.department_id?._id || actor.department_id || null,
      action: leadChanged ? 'CHANGE_TOUR_LEAD' : 'ASSIGN_TOUR_GUIDES',
      resource: 'TourJourney',
      old_value: { guide_id: oldLead, assigned_guides: oldAssigned },
      new_value: { guide_id: journey.guide_id, assigned_guides: journey.assigned_guides },
      reason: reason || 'Phân công Hướng dẫn viên & Trưởng đoàn tạm thời',
      ip_address: ip,
      user_agent: userAgent,
    });

    return await TourJourney.findById(journey._id)
      .populate('guide_id', 'full_name email phone guide_profile')
      .populate('assigned_guides.guide_id', 'full_name email phone guide_profile')
      .lean();
  }
}

module.exports = new GuideService();
