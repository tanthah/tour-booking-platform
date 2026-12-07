import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const customerRoot = path.resolve(__dirname, '..');
const stylesDir = path.resolve(customerRoot, 'styles');

function walkFiles(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      walkFiles(fullPath, predicate, results);
    } else if (predicate(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function readAllCustomerCss() {
  return walkFiles(customerRoot, (name) => name.endsWith('.css')).map((fullPath) => ({
    file: path.relative(customerRoot, fullPath),
    content: fs
      .readFileSync(fullPath, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ''),
  }));
}

function readAllCustomerJs() {
  return walkFiles(customerRoot, (name) => name.endsWith('.js') || name.endsWith('.jsx')).map(
    (fullPath) => ({
      file: path.relative(customerRoot, fullPath),
      content: fs.readFileSync(fullPath, 'utf8'),
    }),
  );
}

describe('Customer UI v2.0 — CSS isolation, Design Tokens & Hygiene', () => {
  it('contains zero !important declarations across all customer CSS files', () => {
    const cssFiles = readAllCustomerCss();
    expect(cssFiles.length).toBeGreaterThanOrEqual(8);
    for (const { file, content } of cssFiles) {
      expect(content, `${file} should not use !important`).not.toMatch(/!important/);
    }
  });

  it('defines only --cust-* custom properties inside :root and resolves every var(--cust-*)', () => {
    const tokensCss = fs
      .readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const rootMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\}/);
    expect(rootMatch).not.toBeNull();

    const vars = [...rootMatch[1].matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]);
    expect(vars.length).toBeGreaterThan(25);
    for (const v of vars) {
      expect(v, `:root variable ${v} must be prefixed with --cust-`).toMatch(/^--cust-/);
    }

    expect(tokensCss).not.toMatch(/--primary\s*:/);
    expect(tokensCss).not.toMatch(/--text-muted\s*:/);

    const definedSet = new Set(vars);
    // Cho phép biến runtime inline được set từ component (ví dụ --cust-toast-duration)
    definedSet.add('--cust-toast-duration');

    for (const { file, content } of readAllCustomerCss()) {
      for (const match of content.matchAll(/var\((--cust-[a-z0-9-]+)/g)) {
        expect(
          definedSet.has(match[1]),
          `${file} references undefined token ${match[1]}`,
        ).toBe(true);
      }
      expect(content, `${file} should not contain deprecated light orange #f06518`).not.toMatch(
        /#f06518/i,
      );
    }

    for (const { file, content } of readAllCustomerJs()) {
      for (const match of content.matchAll(/var\((--cust-[a-z0-9-]+)/g)) {
        expect(
          definedSet.has(match[1]),
          `${file} references undefined token ${match[1]}`,
        ).toBe(true);
      }
      expect(content, `${file} should not contain deprecated light orange #f06518`).not.toMatch(
        /#f06518/i,
      );
    }
  });

  it('does not leak unscoped global element or Bootstrap override selectors', () => {
    const forbiddenLinePatterns = [
      /^\s*\*\s*\{/m,
      /^\s*body\s*\{/m,
      /^\s*a\s*\{/m,
      /^\s*button\s*\{/m,
      /^\s*ul\s*\{/m,
      /^\s*\.card\s*\{/m,
      /^\s*\.btn(\b|-)/m,
      /^\s*\.form-control\b/m,
      /^\s*\.form-label\b/m,
    ];

    for (const { file, content } of readAllCustomerCss()) {
      for (const pattern of forbiddenLinePatterns) {
        expect(content, `${file} leaked global selector matching ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('uses zero native window.alert, window.confirm, or bare alert() calls', () => {
    for (const { file, content } of readAllCustomerJs()) {
      expect(content, `${file} should not call window.alert/window.confirm`).not.toMatch(
        /\bwindow\.(alert|confirm)\s*\(/,
      );
      expect(content, `${file} should not call bare alert()`).not.toMatch(/(^|[^\w.])alert\s*\(/m);
    }
  });

  it('uses unified Vietnamese tone ("bạn", not "quý khách") and "TourGo" brand name', () => {
    for (const { file, content } of readAllCustomerJs()) {
      expect(content, `${file} should not address user as "quý khách"`).not.toMatch(/quý khách/i);
      const withoutComponentName = content.replace(/TourBookingCard/g, '');
      expect(withoutComponentName, `${file} should not contain legacy brand "TourBooking"`).not.toMatch(
        /TourBooking/,
      );
    }
  });

  it('has zero cross-imports from admin/', () => {
    for (const { file, content } of readAllCustomerJs()) {
      expect(content, `${file} must not import from admin/`).not.toMatch(
        /from\s+['"][^'"]*\badmin\//,
      );
    }
  });
});
