const layoutTemplates = require('./email-layout.template');
const authTemplates = require('./auth.templates');
const departureTemplates = require('./departure.templates');
const notificationEventTemplates = require('./notification-events.templates');

module.exports = {
  ...layoutTemplates,
  ...authTemplates,
  ...departureTemplates,
  ...notificationEventTemplates,
};
