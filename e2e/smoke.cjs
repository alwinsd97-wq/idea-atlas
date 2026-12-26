const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  try {
    await page.goto(process.env.E2E_BASE_URL || 'http://127.0.0.1:4173/idea-atlas/', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Good ideas don’t live alone/i }).waitFor();
    await page.keyboard.press('/');
    if (!(await page.getByRole('textbox', { name: 'Search your ideas' }).evaluate((el) => el === document.activeElement))) throw new Error('Slash shortcut did not focus search.');
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: /New entry/i }).first().click();
    await page.getByLabel('Title').fill('Playwright smoke test idea');
    await page.getByLabel('Your note').fill('A browser-level persistence and backup check.');
    await page.getByLabel('Tags').fill('automation, testing');
    await page.getByRole('button', { name: 'Add reference' }).click();
    await page.getByLabel('Reference title').fill('Playwright evidence source');
    await page.getByLabel('URL').fill('https://example.org/research');
    await page.getByLabel('Why it matters').fill('A cited source for this idea.');
    await page.getByRole('button', { name: 'Save entry' }).click();
    await page.getByRole('heading', { name: 'Playwright smoke test idea' }).first().waitFor();
    await page.locator('.detail-evidence').getByText('Playwright evidence source').waitFor();

    await page.getByRole('button', { name: 'Branch this idea' }).click();
    await page.getByRole('heading', { name: 'Create a new branch' }).waitFor();
    await page.getByLabel('Title').fill('Playwright child branch');
    await page.getByLabel('Your note').fill('A second thought connected to the first one.');
    await page.getByLabel('Relationship type for new connections').selectOption('supports');
    await page.getByRole('button', { name: 'Save entry' }).click();
    await page.getByRole('heading', { name: 'Playwright child branch' }).first().waitFor();
    const parentConnection = page.locator('.detail-panel .connected-entry').filter({ hasText: 'Playwright smoke test idea' }).first();
    await parentConnection.getByText('Idea · supports').waitFor();
    await page.locator('.chain-explorer').getByText('Playwright smoke test idea').waitFor();

    // Changing the editor's selection must not silently retype an existing edge.
    await page.getByRole('button', { name: 'Edit entry' }).click();
    await page.getByLabel('Relationship type for new connections').selectOption('challenges');
    await page.getByRole('button', { name: 'Save entry' }).click();
    const preservedConnection = page.locator('.detail-panel .connected-entry').filter({ hasText: 'Playwright smoke test idea' }).first();
    await preservedConnection.getByText('Idea · supports').waitFor();

    await page.keyboard.press('Escape');
    await page.locator('.detail-panel').waitFor({ state: 'detached' });

    const search = page.getByRole('textbox', { name: 'Search your ideas' });
    await search.fill('Playwright smoke test idea');
    await page.getByRole('heading', { name: 'Playwright smoke test idea' }).first().waitFor();
    await search.fill('');
    await page.reload();
    await page.getByRole('heading', { name: 'Playwright smoke test idea' }).first().waitFor();

    await page.getByRole('button', { name: 'Workspace settings' }).first().click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export backup' }).click();
    const download = await downloadPromise;
    if (!download.suggestedFilename().startsWith('ideaatlas-backup-')) throw new Error('Unexpected backup filename');
    const filePath = await download.path();
    if (!filePath) throw new Error('Backup download did not produce a file');

    await page.getByRole('button', { name: 'Import backup' }).click();
    const fileInput = page.getByLabel('Choose an IdeaAtlas backup file');
    await fileInput.setInputFiles(filePath);
    await page.getByRole('status').filter({ hasText: 'Restored' }).waitFor();

    await page.getByRole('textbox', { name: 'Snapshot name' }).fill('Browser test checkpoint');
    await page.getByRole('button', { name: 'Save current snapshot' }).click();
    await page.getByText('Browser test checkpoint').waitFor();

    if (failures.length) throw new Error(`Browser errors: ${failures.join('; ')}`);
    console.log('E2E PASS: create, typed connection creation, relationship preservation on edit, search, refresh persistence, JSON export/import, and snapshot save.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
