import { expect, test } from '@playwright/test';
import { openLab } from './helpers';

// vite preview sends the headers from vercel.json (see vite.config.ts), so these tests run under the production CSP.
test('production CSP is sent and blocks framing', async ({ page }) => {
  const response = await page.goto('/');
  const csp = response?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("script-src 'self'");
});

for (const path of ['/', '/lab?mode=digital']) {
  test(`no CSP violations on ${path}`, async ({ page }) => {
    const problems: string[] = [];
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (e) => {
        (window as unknown as { __csp: string[] }).__csp ??= [];
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });
    page.on('console', (m) => {
      if (/Content Security Policy|Refused to/i.test(m.text())) problems.push(m.text());
    });
    if (path === '/') {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    } else {
      await openLab(page);
    }
    const events = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
    expect([...problems, ...events]).toEqual([]);
  });
}
