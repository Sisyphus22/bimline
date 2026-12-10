import { chromium } from 'playwright-core';
const out='/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1900, height: 1000 } });
const errs=[]; p.on('pageerror', e=>errs.push(String(e).slice(0,200)));
await p.goto('http://localhost:4173/'); await p.waitForTimeout(4000);
await p.screenshot({ path: out+'/b_home.png' });
await p.getByText('New project').click(); await p.waitForTimeout(3000);
await p.screenshot({ path: out+'/b_editor.png' });
const tabs=['Architecture','Structure','Concrete','Steel','Systems','Insert','Annotate','Analyze','Massing & Site','Collaborate','View','Manage','Add-Ins','Modify'];
for (const [i,tb] of tabs.entries()) {
  const el = p.locator('button.rtab').filter({ hasText: tb }).first();
  try { await el.click({ timeout: 3000, force: true }); } catch(e) { console.log('no tab', tb, String(e).slice(0,300)); continue; }
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/tab_${String(i).padStart(2,'0')}.png`, clip: { x: 0, y: 30, width: 1900, height: 115 } });
}
console.log('errors', errs);
await b.close();
