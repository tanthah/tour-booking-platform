/**
 * Re-export tạm (Phase 2 -> xóa ở Phase 25).
 * Module mới hãy import từ ../../infrastructure/realtime/socket và ../../infrastructure/realtime/journey.gateway.
 */
const { initSocket } = require('../../infrastructure/realtime/socket');
const { emitJourneyEvent } = require('../../infrastructure/realtime/journey.gateway');

module.exports = {
  initJourneySocket: initSocket,
  emitJourneyEvent,
};
