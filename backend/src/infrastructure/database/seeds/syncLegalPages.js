const mongoose = require('mongoose');
const { MONGO_URI } = require('../../../config/database.config');
const SitePage = require('../../../modules/support/models/sitePage.model');
const { DEFAULT_PAGES } = require('../../../modules/support/services/support.defaults');

const syncLegalPages = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI chưa được cấu hình trong .env');
    }
    await mongoose.connect(MONGO_URI);

    const legalSlugs = ['terms', 'privacy'];
    const targets = DEFAULT_PAGES.filter((p) => legalSlugs.includes(p.slug));

    for (const page of targets) {
      await SitePage.findOneAndUpdate(
        { slug: page.slug },
        {
          title: page.title,
          subtitle: page.subtitle,
          content: page.content || '',
          sections: page.sections || [],
          is_active: true,
        },
        { upsert: true, new: true, runValidators: true }
      );
      console.log(`Đã đồng bộ trang: ${page.slug}`);
    }
  } catch (error) {
    console.error('Lỗi đồng bộ trang pháp lý:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

syncLegalPages();
