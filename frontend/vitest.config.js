import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

function formatDuration(ms) {
  const safeMs = Math.max(0, Math.round(ms || 0));
  if (safeMs < 1000) return `${safeMs}ms`;
  const sec = safeMs / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const mins = Math.floor(sec / 60);
  const remSec = (sec - mins * 60).toFixed(1);
  return `${mins}m ${remSec}s`;
}

function createSummaryReporter() {
  let runStart = Date.now();

  return {
    onTestRunStart() {
      runStart = Date.now();
    },
    onTestRunEnd(testModules, unhandledErrors = []) {
      const sorted = [...testModules].sort((a, b) =>
        a.relativeModuleId.localeCompare(b.relativeModuleId)
      );

      let totalTests = 0;
      let totalPassedTests = 0;
      let totalSkippedTests = 0;

      const rows = sorted.map((mod) => {
        const allCount = Array.from(mod.children.allTests()).length;
        const passCount = Array.from(mod.children.allTests('passed')).length;
        const failCount = Array.from(mod.children.allTests('failed')).length;
        const skipCount = Array.from(mod.children.allTests('skipped')).length;
        const ok = mod.ok() && failCount === 0;
        const durationMs = mod.diagnostic?.().duration ?? 0;

        totalTests += allCount;
        totalPassedTests += passCount;
        totalSkippedTests += skipCount;

        const skipNote = skipCount > 0 ? ` (${skipCount} skip)` : '';
        const detail =
          allCount > 0
            ? `${passCount}/${allCount}${skipNote}`
            : ok
              ? 'OK'
              : 'error';

        return {
          name: mod.relativeModuleId,
          passed: ok,
          detail,
          duration: formatDuration(durationMs),
        };
      });

      const passedFiles = rows.filter((r) => r.passed).length;
      const failedRows = rows.filter((r) => !r.passed);
      const totalDuration = formatDuration(Date.now() - runStart);
      const maxNameLen = Math.max(1, ...rows.map((r) => r.name.length));
      const maxDetailLen = Math.max(1, ...rows.map((r) => r.detail.length));
      const skipTotalNote = totalSkippedTests > 0 ? ` (${totalSkippedTests} skip)` : '';

      console.log('\n=================================================================================');
      console.log(
        `📊 Kết quả tổng hợp: ${passedFiles}/${rows.length} file PASS | ${totalPassedTests}/${totalTests} test PASS${skipTotalNote} | Tổng thời gian: ${totalDuration}`
      );
      console.log('---------------------------------------------------------------------------------');
      rows.forEach((r, idx) => {
        const num = String(idx + 1).padStart(2, '0');
        const icon = r.passed ? '✅ PASS' : '❌ FAIL';
        console.log(
          `  ${num}. ${icon} | ${r.name.padEnd(maxNameLen)} | ${r.detail.padEnd(maxDetailLen)} | ${r.duration}`
        );
      });
      console.log('---------------------------------------------------------------------------------');

      if (failedRows.length > 0 || unhandledErrors.length > 0) {
        if (failedRows.length > 0) {
          console.error(`❌ Thất bại ${failedRows.length} file: ${failedRows.map((f) => f.name).join(', ')}`);
        }
        if (unhandledErrors.length > 0) {
          console.error(`❌ Có ${unhandledErrors.length} lỗi ngoài luồng (unhandled errors).`);
        }
      } else {
        console.log('✅ TOÀN BỘ SUITE FRONTEND ĐỀU PASS!');
      }
      console.log('=================================================================================\n');
    },
  };
}

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    reporters: ['default', createSummaryReporter()],
    setupFiles: ['./src/admin/__tests__/setup.js'],
    include: [
      'src/admin/__tests__/**/*.test.{js,jsx}',
      'src/customer/__tests__/**/*.test.{js,jsx}',
      'src/shared/__tests__/**/*.test.{js,jsx}',
    ],
  },
});
