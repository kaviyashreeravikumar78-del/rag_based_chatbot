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
      if (key === '/facts') body = [{ id: 'f-1', text: 'I like tulips.' }];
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
    await page.waitForSelector('body[data-ready=true] #stage[data-place=garden][data-trees="1"]');
    assert.equal(await page.locator('h1').count(), 0);
    async function fits() {
      await page.waitForSelector('#stage[data-place] canvas');
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollHeight <= innerHeight &&
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector('canvas').clientHeight === innerHeight,
        ),
      );
    }
    await fits();
    fs.mkdirSync('test-results', { recursive: true });
    await page.screenshot({ path: path.resolve('test-results/desktop.png') });
    const pin = await page.locator('[data-pin=chat]').boundingBox();
    const x = pin.x + pin.width / 2,
      y = pin.y + pin.height + 44;
    await page.mouse.move(x, y);
    assert.equal(await page.locator('#tooltip').innerText(), 'Chat with Sprout');
    await page.mouse.click(x, y);
    await page.waitForSelector('#stage[data-walking=true]');
    await page.waitForSelector('#stage[data-walking=false]');
    await page.screenshot({ path: 'test-results/desk.png' });
    await page.getByRole('button', { name: 'How does RAG work?' }).click();
    await page.getByRole('button', { name: 'Send question' }).click();
    await page.locator('#ask-form button:disabled').waitFor();
    release();
    await page.getByText('A test reply from the garden.', { exact: true }).waitFor();
    assert.equal(await page.locator('#stage').getAttribute('data-state'), 'presenting');
    await page.fill('#question', 'Draft stays here');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#workspace', { state: 'hidden' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForSelector('#stage[data-walking=false]');
    await page.mouse.click(586, 514);
    await page.getByRole('heading', { name: 'Conversation history' }).waitFor({ timeout: 6000 });
    await page.keyboard.press('Escape');
    await page.mouse.click(520, 459);
    await page.getByRole('button', { name: 'Start chatting' }).click({ timeout: 6000 });
    assert.equal(await page.locator('#question').inputValue(), 'Draft stays here');
    assert.equal(await page.locator('.assistant').count(), 1);
    for (const [name, title, x, y] of [
      ['Greenhouse', 'Planting bench', 0.75, 0.29],
      ['Orchard', 'Memory notebook', 0.16, 0.47],
      ['Pond', 'Observation log', 0.75, 0.68],
      ['Shed', 'Workbench settings', 0.25, 0.25],
    ]) {
      await page.click('#return');
      await page.waitForSelector('#stage[data-place=garden]');
      await page.mouse.move(x * 1380, y * 900);
      console.log(name, await page.locator('#tooltip').textContent());
      await page.mouse.click(x * 1380, y * 900);
      await page.getByRole('heading', { name: title }).waitFor({ timeout: 8000 });
      await page.screenshot({ path: path.resolve('test-results/' + name + '.png') });
      if (name === 'Orchard') {
        await page.locator('#window-slider').press('Home');
        assert.equal(await page.locator('#window-preview .message').count(), 0);
        await page.locator('#window-slider').press('End');
        assert.equal(await page.locator('#window-preview .message').count(), 2);
        await page.mouse.click(366, 597);
        await page.getByRole('heading', { name: 'Tend a memory' }).waitFor({ timeout: 6000 });
        await page.keyboard.press('Escape');
      }
    }
    await page.getByLabel('Graphics quality').selectOption('light');
    await page.getByLabel('Reduce motion').check();
    await page.getByRole('button', { name: 'Save settings' }).click();
    await page.waitForFunction(() => document.body.dataset.motion === 'off');
    assert.equal(settings.graphics, 'light');
    assert.equal(settings.reduced_motion, true);
    await page.click('#menu');
    await page.locator('nav a[href="#garden"]').click();
    await page.waitForSelector('#stage[data-place=garden]');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(
      () =>
        document.querySelector('canvas').clientWidth === 390 &&
        document.querySelector('[data-pin=chat]').getBoundingClientRect().right < 390,
    );
    await fits();
    await page.screenshot({ path: 'test-results/mobile-garden.png' });
    await page.click('#dock a[href="#chat"]');
    await page.waitForSelector('#question');
    await page.screenshot({ path: path.resolve('test-results/mobile.png'), fullPage: true });
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Mobile layout overflows',
    );
    await page.getByRole('button', { name: 'History' }).click();
    assert(await page.getByRole('dialog').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    for (let i = 0; i < 12; i++) {
      messages.push(
        { role: 'user', content: 'Another question ' + i },
        { role: 'assistant', content: 'A longer reply. '.repeat(20) },
      );
    }
    await page.reload();
    await page.waitForSelector('body[data-ready=true] #transcript');
    assert(await page.locator('#transcript').evaluate((box) => box.scrollHeight > box.clientHeight));
    await fits();
    await page.setViewportSize({ width: 844, height: 390 });
    await page.click('#return');
    await page.waitForSelector('#stage[data-place=garden]');
    await page.screenshot({ path: 'test-results/landscape.png' });
    await fits();
    await page.click('#menu');
    await page.click('[data-action=pip]');
    await page.getByText('Pip is happy to see you.').waitFor();
    await page.click('#motion');
    await page.waitForSelector('[aria-label="Resume garden animation"]');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto(base + '/#garden');
    await page.reload();
    await page.waitForSelector('body.fallback[data-ready=true]');
    await page.click('[data-pin=greenhouse]');
    await page.waitForSelector('#drop');
    await page.keyboard.press('Escape');
    await page.click('#dock a[href="#chat"]');
    await page.waitForSelector('#question');
    assert.deepEqual(errors, []);
    console.log(
      'Browser checks passed: laptop, landmarks, history, memory, graphics, mobile and WebGL fallback (mock API).',
    );
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err.stack);
  process.exitCode = 1;
});
