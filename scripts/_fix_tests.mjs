import ts from 'typescript';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const map = JSON.parse(readFileSync('/home/claude/i18nwork/ptmap.json','utf8'));
const files=[]; const walk=(d)=>{for(const n of readdirSync(d)){const p=join(d,n); if(/node_modules|dist|[\\/]langs[\\/]/.test(p)) continue; const st=statSync(p); if(st.isDirectory()) walk(p); else if(/\.test\.tsx?$/.test(n)) files.push(p);}};
for (const d of ['apps/web/src','packages','tests']) walk(d);
const esc=(s,q)=>{s=s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n'); if(q==='`') return s.replace(/`/g,'\\`').replace(/\$\{/g,'\\${'); return s.split(q).join('\\'+q);};
let total=0, nf=0;
for (const f of files){
  const src=readFileSync(f,'utf8'); const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,f.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const reps=[];
  const visit=(n)=>{ if((ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) && Object.prototype.hasOwnProperty.call(map,n.text)){ const s=n.getStart(sf); const q=src[s]; reps.push([s+1,n.getEnd()-1,esc(map[n.text],q)]); }
    if(ts.isTemplateExpression(n)){ for(const part of [n.head,...n.templateSpans.map(x=>x.literal)]){ const s0=part.getStart(sf); const e0=part.getEnd(); const a=s0+1, b= part.kind===ts.SyntaxKind.TemplateTail? e0-1 : e0-2; const raw=src.slice(a,b); if(raw.trim() && Object.prototype.hasOwnProperty.call(map,raw)) reps.push([a,b,map[raw].replace(/`/g,'\\`').replace(/\$\{/g,'\\${')]); } }
    ts.forEachChild(n,visit); };
  visit(sf);
  if(!reps.length) continue;
  reps.sort((x,y)=>y[0]-x[0]); let out=src; for(const [a,b,r] of reps) out=out.slice(0,a)+r+out.slice(b);
  writeFileSync(f,out); total+=reps.length; nf++;
}
console.log('test literals replaced',total,'in',nf,'files');
