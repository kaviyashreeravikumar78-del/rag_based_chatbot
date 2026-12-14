// npm install --prefix .tools playwright-core@1.58.2
// Point BLOOM_BROWSER at Chrome, or install Playwright's Chromium.
const { chromium } = require('../.tools/node_modules/playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.BLOOM_BROWSER || chromium.executablePath(),
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const sessions = [],
      messages = [];
    let settings = {
      window_size: 3,
      input_budget: 4096,
      output_budget: 512,
      top_k: 4,
      chunk_size: 160,
      chunk_overlap: 24,
      temperature: 0.5,
      threshold: 0.25,
      preferred_model: '',
      graphics: 'full',
      animations: true,
      reduced_motion: false,
      sound: false,
    };
    let release;
    const hold = new Promise((resolve) => {
      release = resolve;
    });
    // Browser tests isolate rendering and event handling from Groq and the real library.
    await page.route('**/api/**', async (route) => {
      const req = route.request(),
        url = new URL(req.url()),
        key = url.pathname.replace('/api', '');
      let body = [];
      if (key === '/settings') {
        if (req.method() === 'PATCH') settings = { ...settings, ...req.postDataJSON() };
        body = settings;
      }
      if (key === '/metrics')
        body = { indexed_documents: 0, saved_memories: 0, total_chunks: 0, journey: [] };
      if (key === '/sessions') {
        if (req.method() === 'POST') {
          body = { id: 'test-journal', title: 'Test journal' };
          sessions.push(body);
        } else body = sessions;
      }
      if (key.endsWith('/messages')) body = messages;
      if (key.endsWith('/context')) body = { recent: messages, summary: '' };
      if (key === '/models') body = { models: ['test-model'] };
      if (key === '/chat') {
        await hold;
        const question = req.postDataJSON().question,
          answer = 'A test reply from the garden.';
        messages.push({ role: 'user', content: question }, { role: 'assistant', content: answer });
        await route.fulfill({
          contentType: 'application/x-ndjson',
          body:
            [
              { event: 'retrieval_started' },
              { event: 'generation_started' },
              { event: 'generation_completed', answer, sources: [], model: 'test-model' },
            ]
              .map((v) => JSON.stringify(v))
              .join('\n') + '\n',
        });
        return;
      }
      await route.fulfill({ json: body });
    });
    const base = process.env.BLOOM_URL || 'http://127.0.0.1:8000';
    await page.goto(base);
    await page.waitForSelector('#stage canvas');
    await page.waitForFunction(() => document.querySelector('.ledger strong')?.textContent === '0');
    fs.mkdirSync('test-results', { recursive: true });
    await page.screenshot({ path: path.resolve('test-results/desktop.png') });
    await page.getByRole('button', { name: 'How does RAG work?' }).click();
    await page.getByRole('button', { name: 'Send question' }).click();
    await page.locator('#ask-form button:disabled').waitFor();
    release();
    await page.getByText('A test reply from the garden.', { exact: true }).waitFor();
    assert.equal(await page.locator('#stage').getAttribute('data-state'), 'presenting');
    for (const [name, title] of [
      ['Greenhouse', 'The Greenhouse'],
      ['Orchard', 'Memory Orchard'],
      ['Pond', 'Research Pond'],
      ['Shed', 'Garden Shed'],
    ]) {
      await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
      await page.getByRole('heading', { level: 1, name: title }).waitFor();
      await page.screenshot({ path: path.resolve('test-results/' + name + '.png') });
    }
    await page.getByLabel('Graphics quality').selectOption('light');
    await page.getByLabel('Reduce motion').check();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await page.waitForFunction(() => document.body.dataset.motion === 'off');
    assert.equal(settings.graphics, 'light');
    assert.equal(settings.reduced_motion, true);
    await page.getByRole('navigation').getByRole('link', { name: 'Garden', exact: true }).click();
    await page.getByRole('button', { name: 'New chat' }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.screenshot({ path: path.resolve('test-results/mobile.png'), fullPage: true });
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Mobile layout overflows',
    );
    await page.getByRole('button', { name: 'History' }).click();
    assert(await page.getByRole('dialog').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      'Browser checks passed: desktop, mobile, five locations, chat events, history, lightweight graphics and reduced motion (mock API).',
    );
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err.stack);
  process.exitCode = 1;
});
