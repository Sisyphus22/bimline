import { chromium } from 'playwright-core';
const out='/home/claude/shots';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errs=[]; p.on('pageerror', e=>errs.push(String(e).slice(0,200)));
await p.goto('http://localhost:4173/'); await p.waitForTimeout(4000);
await p.getByText('New project').click(); await p.waitForTimeout(3000);
await p.locator('button.rb-btn').filter({ hasText: /^Wall/ }).first().click({ force: true });
await p.waitForTimeout(500);
const pts=[[600,350],[1100,350],[1100,700],[600,700],[600,350]];
for (const [x,y] of pts) { await p.mouse.move(x,y); await p.waitForTimeout(150); await p.mouse.click(x,y); await p.waitForTimeout(300); }
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(500);
// door
await p.locator('button.rb-btn').filter({ hasText: /^Door/ }).first().click({ force: true }); await p.waitForTimeout(400);
await p.mouse.move(850,350); await p.waitForTimeout(200); await p.mouse.click(850,350); await p.waitForTimeout(400);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
await p.locator('button.rb-btn').filter({ hasText: /^Window/ }).first().click({ force: true }); await p.waitForTimeout(400);
await p.mouse.move(1100,520); await p.waitForTimeout(200); await p.mouse.click(1100,520); await p.waitForTimeout(400);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(600);
await p.mouse.wheel(0,-300); await p.waitForTimeout(400);
await p.screenshot({ path: out+'/w_plan.png' });
await p.mouse.move(600,350); await p.waitForTimeout(400);
await p.screenshot({ path: out+'/w_plan_zoom.png', clip:{x:500,y:250,width:300,height:200} });
// 3D
await p.locator('button.rtab').filter({ hasText: 'View' }).first().click({ force: true }); await p.waitForTimeout(400);
await p.locator('button.rb-btn').filter({ hasText: /^3D View/ }).first().click({ force: true }); await p.waitForTimeout(5000);
await p.screenshot({ path: out+'/w_3d.png' });
const status = await p.locator('.statusbar, footer').first().innerText().catch(()=> '');
console.log('status:', status.slice(0,200)); console.log('errors', errs);
await b.close();
