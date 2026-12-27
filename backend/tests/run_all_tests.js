/**
 * Bộ chạy kiểm thử tổng hợp (npm test) cho Backend TourGo (Phase 25)
 * - `npm run test:unit` / `node tests/run_all_tests.js --unit`: Chạy toàn bộ unit & architecture/v1 test (không cần MongoDB)
 * - `npm test` / `node tests/run_all_tests.js`: Chạy toàn bộ unit test + integration test có DB
 */
const { spawn } = require('child_process');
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

function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`;
  const sec = ms / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const remSec = (sec - mins * 60).toFixed(1);
  return `${mins}m ${remSec}s`;
}

function extractSuiteDetail(output, exitCode) {
  const ratioMatch = output.match(/(\d+)\s*\/\s*(\d+)\s*(?:TEST CASES|TESTS)\s*(?:PASSED|ĐÃ VƯỢT QUA)/i);
  const skipMatch = output.match(/\((\d+)\s*SKIPPED\)/i);
  const skippedCount = skipMatch ? Number(skipMatch[1]) : 0;
  const skipNote = skippedCount > 0 ? ` (${skippedCount} skip)` : '';

  if (ratioMatch) {
    const detail = `${ratioMatch[1]}/${ratioMatch[2]}${skipNote}`;
    return exitCode === 0 ? detail : `${detail} [exit ${exitCode}]`;
  }

  const assertionMatch = output.match(/(\d+)\s+assertions\s+passed/i);
  if (assertionMatch && exitCode === 0) {
    return `${assertionMatch[1]} assertions`;
  }

  const groupMatch = output.match(/TẤT CẢ\s+(\d+)\s+(?:VẤN ĐỀ|BÀI KIỂM THỬ|NHÓM KIỂM THỬ)/i);
  if (groupMatch && exitCode === 0) {
    return `${groupMatch[1]}/${groupMatch[1]}`;
  }

  const passLines = output.match(/^\s*PASS\s*\[/gm);
  if (passLines && passLines.length > 0 && exitCode === 0) {
    return `${passLines.length}/${passLines.length}`;
  }

  return exitCode === 0 ? 'OK' : `exit code ${exitCode}`;
}

function runSuite(suite) {
  return new Promise((resolve) => {
    const start = Date.now();
    let output = '';

    const child = spawn(process.execPath, [path.join(backendRoot, suite)], {
      cwd: backendRoot,
      stdio: ['inherit', 'pipe', 'pipe'],
      env: process.env,
    });

    child.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      output += chunk.toString('utf8');
    });

    child.stderr.on('data', (chunk) => {
      process.stderr.write(chunk);
      output += chunk.toString('utf8');
    });

    child.on('error', (err) => {
      console.error(`❌ Không thể chạy ${suite}:`, err.message);
      resolve({
        suite,
        exitCode: 1,
        passed: false,
        durationMs: Date.now() - start,
        detail: `spawn error`,
      });
    });

    child.on('close', (code) => {
      const exitCode = code === null ? 1 : code;
      resolve({
        suite,
        exitCode,
        passed: exitCode === 0,
        durationMs: Date.now() - start,
        detail: extractSuiteDetail(output, exitCode),
      });
    });
  });
}

async function main() {
  const totalStart = Date.now();
  const results = [];

  console.log(`\n🚀 Chạy bộ kiểm thử TourGo Backend (${unitOnly ? 'UNIT / OFFLINE' : 'FULL SUITE'}: ${suites.length} file)`);
  console.log(`📁 Thư mục tourgo-test: ${testDirCtx.dirs.root}\n`);

  for (const suite of suites) {
    console.log(`--- ▶ ${suite} ---`);
    const result = await runSuite(suite);
    results.push(result);
  }

  const passedCount = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed);
  const totalDurationMs = Date.now() - totalStart;
  const maxNameLen = Math.max(...results.map((r) => r.suite.length));
  const maxDetailLen = Math.max(...results.map((r) => r.detail.length));

  console.log('\n==========================================================================');
  console.log(`📊 Kết quả tổng hợp: ${passedCount}/${suites.length} suite PASS | Tổng thời gian: ${formatDuration(totalDurationMs)}`);
  console.log('--------------------------------------------------------------------------');
  results.forEach((r, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const icon = r.passed ? '✅ PASS' : '❌ FAIL';
    const name = r.suite.padEnd(maxNameLen);
    const detail = r.detail.padEnd(maxDetailLen);
    console.log(`  ${num}. ${icon} | ${name} | ${detail} | ${formatDuration(r.durationMs)}`);
  });
  console.log('--------------------------------------------------------------------------');

  writeTestLog(
    'run_all_tests',
    `mode=${unitOnly ? 'unit' : 'full'} passed=${passedCount}/${suites.length} duration=${formatDuration(totalDurationMs)} failed=${failed.map((f) => f.suite).join(',') || 'none'}`
  );

  if (failed.length > 0) {
    console.error(`❌ Thất bại ${failed.length} suite: ${failed.map((f) => `${f.suite} (exit ${f.exitCode})`).join(', ')}`);
    console.log('==========================================================================\n');
    process.exit(1);
  }

  console.log('✅ TOÀN BỘ SUITE ĐỀU PASS!');
  console.log('==========================================================================\n');
}

main();
