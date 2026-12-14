const { chromium } = require('../.tools/node_modules/playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BLOOM_BROWSER || chromium.executablePath(),
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 850 },
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.setDefaultTimeout(45000);
    await page.goto('http://127.0.0.1:8796/#greenhouse');
    await page.waitForSelector('#stage canvas');
    await page.waitForSelector('body[data-ready=true] #stage[data-place=greenhouse]');
    assert.equal(await page.locator('[data-action=doc]').count(), 0, 'Use an empty test greenhouse');
    await page.locator('input[type=file]').setInputFiles({
      name: 'garden-record.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(
        'In Winterdale botanical garden, the nine painted wagons carry wildflower seeds to the hilltop every Friday.',
      ),
    });
    await page.locator('[data-action=doc]').first().waitFor({ timeout: 120000 });
    await page.waitForSelector('#stage[data-plants="1"]');
    await page.screenshot({ path: 'test-results/planted.png' });
    await page.mouse.move(231, 582);
    assert.equal(await page.locator('#tooltip').innerText(), 'garden-record.txt');
    await page.mouse.click(231, 582);
    await page.locator('[data-action=use-doc]').click();
    await page.waitForSelector('#question');
    await page.getByRole('button', { name: 'New chat' }).click();
    await page.locator('.welcome').waitFor();
    await page.fill('#question', 'What do the nine painted wagons in Winterdale carry to the hilltop?');
    await page.click('.send');
    await page.locator('.assistant .sources summary').first().waitFor({ timeout: 95000 });
    assert.match(await page.locator('.assistant').innerText(), /wildflower/i);
    await page.locator('.assistant .sources summary').first().click();
    assert.match(await page.locator('.sources blockquote').innerText(), /Winterdale/);
    await page.waitForSelector('#stage[data-highlighted="1"][data-passages="1"]');
    await page.screenshot({ path: 'test-results/cited.png' });
    await page.click('#menu');
    await page.locator('nav a[href="#pond"]').click();
    await page.waitForSelector('#journey');
    assert.match(await page.locator('.body').innerText(), /FAISS similarity search/);
    await page.getByText('Answer delivered').click();
    assert.match(await page.locator('.journey-step[open] p').innerText(), /wildflower/i);
    await page.click('#menu');
    await page.locator('nav a[href="#greenhouse"]').click();
    await page.locator('[data-action=doc]').first().click();
    await page.locator('[data-action=delete-doc]').click();
    await page.locator('[data-action=confirm-remove]').click();
    await page.getByText(/Your planting spaces/).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'Live browser passed: real TXT upload, scope selection, Groq completion, expanded source, pond journey, deletion.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
