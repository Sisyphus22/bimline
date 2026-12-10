import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const vocab=new Set(JSON.parse(readFileSync('/home/claude/i18nwork/ptvocab.json','utf8')));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1700, height: 950 } });
await p.goto('http://localhost:4173/'); await p.waitForTimeout(4000);
await p.getByText('New project').click(); await p.waitForTimeout(3000);
const btn=(n)=>p.getByRole('button', { name: n, exact: true }).first();
const found=new Map();
const scan=async(tag)=>{ const txt=await p.evaluate(()=>{ const out=[]; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const s=n.textContent.trim(); if(s) out.push(s);} document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e=>{ for(const a of ['title','aria-label','placeholder']){ const v=e.getAttribute(a); if(v) out.push(v);} }); return out; });
  for(const s of txt){ const ws=(s.toLowerCase().match(/[a-zà-ÿ]+/g)||[]); if(ws.some(w=>vocab.has(w))) { if(!found.has(s)) found.set(s,tag);} } };
await scan('editor');
await btn('Wall').click(); await p.waitForTimeout(400);
for (const [x,y] of [[700,350],[1150,350],[1150,650]]) { await p.mouse.move(x,y,{steps:3}); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(300); }
await scan('wall tool'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
await p.mouse.click(900,350); await p.waitForTimeout(500); await scan('wall selected');
await p.keyboard.press('Escape');
for (const tb of ['Architecture','Structure','Concrete','Steel','Systems','Insert','Annotate','Analyze','Massing & Site','Collaborate','View','Manage','Add-Ins','Modify']) { await p.locator('button.rtab').filter({hasText: tb}).first().click({force:true}); await p.waitForTimeout(250); await scan('tab '+tb); }
await p.locator('button.rtab.file').click(); await p.waitForTimeout(600); await scan('file menu'); await p.keyboard.press('Escape');
await p.locator('button.rtab').filter({hasText:'Manage'}).first().click({force:true}); await p.waitForTimeout(300);
await btn('Materials').click().catch(()=>{}); await p.waitForTimeout(1200); await scan('materials'); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
await p.locator('button.rtab').filter({hasText:'Architecture'}).first().click({force:true});
await btn('Library').click().catch(()=>{}); await p.waitForTimeout(1500); await scan('library'); await p.screenshot({path:'/home/claude/shots/library.png'}); await p.keyboard.press('Escape');
await btn('Component Creator').click().catch(()=>{}); await p.waitForTimeout(1500); await scan('component creator'); await p.screenshot({path:'/home/claude/shots/creator.png'}); await p.keyboard.press('Escape');
for (const [s,t] of found) console.log(t,'|',s.slice(0,120));
await b.close();
