const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2032, height: 1000 } });
await p.goto('file:///' + process.cwd().replace(/\\/g,'/') + '/storyboard.html'); await p.waitForTimeout(800);
await p.screenshot({ path: 'storyboard.png', fullPage: true }); await b.close(); })();
