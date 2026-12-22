/**
 * Bộ chạy kiểm thử tổng hợp (npm test) cho Backend TourGo (Phase 25)
 * - `npm run test:unit` / `node tests/run_all_tests.js --unit`: Chạy toàn bộ unit & architecture/v1 test (không cần MongoDB)
 * - `npm test` / `node tests/run_all_tests.js`: Chạy toàn bộ unit test + integration test có DB
 */
const { spawnSync } = require('child_process');
const path = require('path');
const { ensureTourgoTestDir, writeTestLog } = require('./setup_tourgo_test');

const testDirCtx = ensureTourgoTestDir();

const UNIT_SUITES = [
  'tests/test_cloudinary_helper.js',
  'tests/test_review_image_upload.js',
  'tests/test_api_v1_and_architecture.js',
  'tests/test_notifications_and_mailer_unit.js',
  'tests/test_email_composer_unit.js',
  'tests/test_page_banner.js',
];

const DB_INTEGRATION_SUITES = [
  'tests/testDepartmentAuthorization.js',
  'tests/testRbacSecurity.js',
  'tests/test_edge_cases.js',
  'tests/test_order_module.js',
  'tests/test_journey_module.js',
  'tests/test_souvenir_module.js',
  'tests/test_review_module.js',
  'tests/test_tour_departure.js',
  'tests/test_auth_otp_and_account_lifecycle.js',
  'tests/test_pricing_coupon_and_counter.js',
  'tests/test_payment_and_cancellation_flows.js',
  'tests/test_scheduler_jobs.js',
  'tests/test_rbac_matrix_and_security.js',
  'tests/test_concurrency_race_condition.js',
];

const unitOnly = process.argv.includes('--unit');
const suites = unitOnly ? UNIT_SUITES : [...UNIT_SUITES, ...DB_INTEGRATION_SUITES];

const backendRoot = path.resolve(__dirname, '..');
let passed = 0;
const failed = [];

console.log(`\n🚀 Chạy bộ kiểm thử TourGo Backend (${unitOnly ? 'UNIT / OFFLINE' : 'FULL SUITE'}: ${suites.length} file)`);
console.log(`📁 Thư mục tourgo-test: ${testDirCtx.dirs.root}\n`);

for (const suite of suites) {
  console.log(`--- ▶ ${suite} ---`);
  const res = spawnSync(process.execPath, [path.join(backendRoot, suite)], {
    cwd: backendRoot,
    stdio: 'inherit',
    env: process.env,
  });

  if (res.status === 0) {
    passed++;
  } else {
    failed.push({ suite, exitCode: res.status });
  }
}

console.log('\n========================================');
console.log(`📊 Kết quả tổng hợp: ${passed}/${suites.length} suite PASS`);
writeTestLog('run_all_tests', `mode=${unitOnly ? 'unit' : 'full'} passed=${passed}/${suites.length} failed=${failed.map((f) => f.suite).join(',') || 'none'}`);
if (failed.length > 0) {
  console.error('❌ Các suite thất bại:');
  for (const f of failed) {
    console.error(`   - ${f.suite} (exit code ${f.exitCode})`);
  }
  console.log('========================================\n');
  process.exit(1);
}
console.log('✅ TOÀN BỘ SUITE ĐỀU PASS!');
console.log('========================================\n');
