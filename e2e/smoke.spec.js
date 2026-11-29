/**
 * Playwright E2E Smoke Test Suite for TravelOps V4.
 * Run after installing Playwright (`npx playwright test`) against running app URL.
 */

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173';

export async function runSmokeSuite(page) {
  // 1. Login route loads without uncaught console/page errors
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.waitForSelector('input[type="email"], input[type="text"]');

  // 2. Public tracker route renders cleanly without login
  await page.goto(`${BASE_URL}/track`, { waitUntil: 'networkidle' });
  await page.waitForSelector('input');

  if (pageErrors.length > 0) {
    throw new Error(`Uncaught runtime page errors: ${pageErrors.join(' | ')}`);
  }
}
