// Optional browser integration test while both servers are running.
// npm install --no-save --package-lock=false playwright
// npx playwright install chromium
// node tests/browser-smoke.cjs
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173');
    await page.getByText('API connected', { exact: true }).waitFor();
    assert(await page.getByRole('button', { name: 'Classify ticket' }).isDisabled());
    await page.getByRole('button', { name: 'Use example' }).click();
    assert.equal(await page.getByLabel('Subject').inputValue(), 'VPN problem');
    const responsePromise = page.waitForResponse(r => r.url().endsWith('/api/predict') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Classify ticket' }).click();
    const response = await responsePromise;
    assert.equal(response.status(), 200);
    const data = await response.json();
    assert.equal(data.category, 'network');
    await page.getByText('Network', { exact: true }).waitFor();
    await page.getByText((Math.min(data.score * 100, 100)).toFixed(2) + '%', { exact: true }).waitFor();
    console.log('Live browser prediction:', JSON.stringify(data));
    if (process.env.SCREENSHOT_PATH) await page.screenshot({ path: process.env.SCREENSHOT_PATH, fullPage: true });
    await page.getByRole('button', { name: 'Clear' }).click();
    assert.equal(await page.getByLabel('Description').inputValue(), '');
    await page.getByText('No prediction yet').waitFor();
    await page.getByLabel('Description').fill('!!!');
    await page.getByRole('button', { name: 'Classify ticket' }).click();
    await page.getByText('Ticket must contain meaningful text.').waitFor();
    await page.getByRole('button', { name: 'Clear' }).click();
    await page.getByLabel('Subject').fill('Battery issue');
    await page.getByLabel('Description').fill('My laptop battery is not charging.');
    await page.getByRole('button', { name: 'Classify ticket' }).click();
    await page.getByText('Hardware', { exact: true }).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    assert.deepEqual(errors, []);
    console.log('PASS: health, input, live network/hardware predictions, clear, validation, mobile layout, no page errors.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
