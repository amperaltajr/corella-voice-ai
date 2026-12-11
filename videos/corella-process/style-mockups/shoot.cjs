const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
for (const f of process.argv.slice(2)) { await p.goto('file:///' + process.cwd().replace(/\\/g,'/') + '/' + f); await p.waitForTimeout(400); await p.screenshot({ path: f.replace('.html','.png') }); }
await b.close(); })();
