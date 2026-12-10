import { chromium } from 'playwright-core';
const url = process.argv[2]; const out = process.argv[3];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('console', m => { if (m.type()==='error') console.log('console:', m.text().slice(0,200)); });
await p.goto(url); await p.waitForTimeout(8000);
await p.screenshot({ path: out });
console.log(await p.title());
await b.close();
