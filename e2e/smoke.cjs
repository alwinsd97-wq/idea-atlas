const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  try {
    await page.goto(process.env.E2E_BASE_URL || 'http://127.0.0.1:4173/idea-atlas/', { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Knowledge overview/i }).waitFor();
    await page.getByRole('group', { name: 'Interactive knowledge map preview' }).waitFor();
    await page.getByRole('button', { name: /Add your first entry/ }).waitFor();
    await page.getByRole('button', { name: 'With references' }).click();
    await page.getByText('No matching entries have references.').waitFor();
    await page.getByRole('group', { name: 'Map lens' }).getByRole('button', { name: 'All entries' }).click();
    await page.getByRole('button', { name: 'Inspect The art of noticing' }).focus();
    await page.keyboard.press('Enter');
    await page.locator('.detail-panel').getByRole('heading', { name: 'The art of noticing' }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.detail-panel').waitFor({ state: 'detached' });
    if (await page.locator('canvas').count() !== 0) throw new Error('Overview must not mount WebGL.');
    await page.getByRole('button', { name: '3D view' }).click();
    await page.getByRole('group', { name: 'Graph view' }).getByRole('button', { name: '3D view' }).waitFor();
    await page.locator('.obs-live-viewport canvas, .obs-live-viewport .graph-fallback, .obs-live-error').first().waitFor();
    if (await page.locator('.obs-live-viewport canvas').count()) {
      await page.locator('.obs-live-viewport [data-scene-ready="true"]').first().waitFor();
      await page.getByRole('button', { name: 'Play hero orbit' }).click();
      await page.getByRole('button', { name: 'Pause hero orbit' }).click();
      await page.getByRole('button', { name: 'Reset hero camera' }).click();
    }
    await page.getByRole('button', { name: '2D map', exact: true }).click();
    await page.getByRole('group', { name: 'Interactive knowledge map preview' }).waitFor();
    await page.locator('.obs-live-viewport').waitFor({ state: 'detached' });


    await page.keyboard.press('/');
    if (!(await page.getByRole('textbox', { name: 'Search your ideas' }).evaluate((el) => el === document.activeElement))) throw new Error('Slash shortcut did not focus search.');
    await page.keyboard.press('Escape');

    await page.keyboard.press('Control+k');
    await page.getByRole('dialog', { name: 'Command palette' }).waitFor();
    await page.getByRole('option', { name: 'New entry' }).click();
    await page.getByRole('heading', { name: 'New entry' }).waitFor();
    await page.getByRole('button', { name: 'Cancel' }).click();

    await page.keyboard.press('Control+k');
    await page.getByRole('option', { name: 'Flat 2D map' }).click();
    await page.getByRole('heading', { name: 'Knowledge map' }).waitFor();
    await page.getByRole('button', { name: '2D' }).waitFor();
    if (await page.getByRole('button', { name: '2D' }).getAttribute('aria-pressed') !== 'true') throw new Error('Command palette did not switch the graph to 2D.');
    await page.getByRole('link', { name: 'Back to overview' }).click();
    await page.getByRole('heading', { name: /Knowledge overview/i }).waitFor();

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
    await page.locator('.obs-next').getByText('Playwright smoke test idea').waitFor();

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

    // Changing the editor's default must not silently retype an existing edge.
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

    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByRole('button', { name: 'Copy share link' }).click();
    const clipboardStatus = page.getByRole('status').filter({
      hasText: /Read-only share link copied|Clipboard access is unavailable|Could not copy the share link/,
    });
    await clipboardStatus.waitFor();
    const clipboardMessage = await clipboardStatus.textContent();
    if (clipboardMessage?.includes('copied to clipboard')) {
      const copiedShareUrl = await page.evaluate(() => navigator.clipboard.readText());
      if (!copiedShareUrl.includes('#atlas-share=v1.')) throw new Error('Copied share link is missing the IdeaAtlas share payload.');
    } else if (!clipboardMessage?.includes('Clipboard access is unavailable') && !clipboardMessage?.includes('Could not copy the share link')) {
      throw new Error(`Unexpected clipboard fallback: ${clipboardMessage}`);
    }

    const htmlViewerDownloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export HTML viewer' }).click();
    const htmlViewerDownload = await htmlViewerDownloadPromise;
    if (!/^ideaatlas-viewer-\d{4}-\d{2}-\d{2}\.html$/.test(htmlViewerDownload.suggestedFilename())) throw new Error('Unexpected HTML viewer filename.');

    await page.getByRole('textbox', { name: 'Snapshot name' }).fill('Browser test checkpoint');
    await page.getByRole('button', { name: 'Save current snapshot' }).click();
    await page.getByText('Browser test checkpoint').waitFor();

    const sharedAtlas = {
      entries: [{
        id: 'shared-e2e',
        title: 'Imported shared thought',
        content: 'Loaded from a read-only share URL.',
        type: 'Idea',
        tags: ['sharing'],
        demo: false,
        updated: '2026-12-26T00:00:00.000Z',
        references: [],
      }],
      relationships: [],
    };
    const sharePayload = Buffer.from(JSON.stringify(sharedAtlas), 'utf8').toString('base64url');
    await page.evaluate((hash) => { window.location.hash = hash; }, `#atlas-share=v1.${sharePayload}`);
    await page.getByRole('button', { name: 'Import shared atlas' }).waitFor();
    await page.getByRole('button', { name: 'Import shared atlas' }).click();
    await page.getByRole('status').filter({ hasText: 'Loaded 1 entries and 0 connections from share link.' }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('heading', { name: 'Imported shared thought' }).first().waitFor();

    if (failures.length) throw new Error(`Browser errors: ${failures.join('; ')}`);
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    mobile.on('pageerror', (error) => failures.push(error.message));
    await mobile.goto(process.env.E2E_BASE_URL || 'http://127.0.0.1:4173/idea-atlas/', { waitUntil: 'networkidle' });
    await mobile.getByRole('heading', {name:'Knowledge overview',level:1}).waitFor();
    await mobile.getByRole('button', {name:'Open menu'}).click();
    await mobile.locator('#workspace-sidebar nav').getByRole('link',{name:'All entries'}).click();
    await mobile.getByRole('heading',{name:'All entries',level:1}).waitFor();
    if (await mobile.getByRole('button',{name:'Open menu'}).getAttribute('aria-expanded') !== 'false') throw new Error('Mobile navigation did not close after selecting a page.');
    await mobile.getByRole('button',{name:'Open menu'}).click();
    await mobile.getByRole('button',{name:'Close navigation menu'}).click();
    await mobile.locator('.mobile-menu-backdrop').waitFor({state:'detached'});
    if (await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw new Error('Mobile view overflows the viewport.');
    await mobile.close();
    if(failures.length) throw new Error(failures.join('\n'));
    console.log('E2E PASS: command palette shortcuts/actions/navigation, typed relationship preservation, JSON backup, share-link copy/import, offline HTML export, and snapshots.');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
