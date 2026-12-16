import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const stylesDir = path.resolve(__dirname, '../styles');

function readAllAdminCss() {
  const files = fs.readdirSync(stylesDir).filter((f) => f.endsWith('.css'));
  return files.map((file) => ({
    file,
    content: fs
      .readFileSync(path.join(stylesDir, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ''),
  }));
}

describe('Admin Đợt 1 — CSS isolation & Design Tokens', () => {
  it('contains zero !important declarations in admin/styles', () => {
    for (const { file, content } of readAllAdminCss()) {
      expect(content, `${file} should not use !important`).not.toMatch(/!important/);
    }
  });

  it('defines only --admin-* custom properties inside :root to avoid Customer collisions', () => {
    const tokensCss = fs.readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8');
    const rootMatch = tokensCss.match(/:root\s*\{([\s\S]*?)\}/);
    expect(rootMatch).not.toBeNull();
    const vars = [...rootMatch[1].matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]);
    expect(vars.length).toBeGreaterThan(20);
    for (const v of vars) {
      expect(v, `:root variable ${v} must be prefixed with --admin-`).toMatch(/^--admin-/);
    }
    // Đợt 6: Không còn alias biến cũ trong tokens.css và mọi var(--admin-*) đều được định nghĩa
    expect(tokensCss).not.toMatch(/--primary-color\s*:/);
    expect(tokensCss).not.toMatch(/--text-muted\s*:/);

    const definedSet = new Set(vars);
    for (const { file, content } of readAllAdminCss()) {
      for (const match of content.matchAll(/var\((--admin-[a-z0-9-]+)/g)) {
        expect(
          definedSet.has(match[1]),
          `${file} references undefined token ${match[1]}`,
        ).toBe(true);
      }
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

    for (const { file, content } of readAllAdminCss()) {
      for (const pattern of forbiddenLinePatterns) {
        expect(content, `${file} leaked global selector matching ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('keeps portal .admin-root.admin-modal overlay transparent so backdrop stays see-through', () => {
    const componentsCss = fs.readFileSync(path.join(stylesDir, 'components.css'), 'utf8');
    expect(componentsCss).toMatch(
      /\.admin-root\.admin-modal\s*\{[^}]*background-color:\s*transparent;/s
    );
  });
});
