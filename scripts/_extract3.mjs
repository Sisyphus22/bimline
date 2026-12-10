import ts from 'typescript';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const vocab=new Set(JSON.parse(readFileSync('/home/claude/i18nwork/ptvocab.json','utf8')));
const IGN=/(^|[\\/])(i18n|node_modules|dist|langs|debug)([\\/]|$)|\.test\.|\.spec\.|[\\/]i18n[A-Za-z]*\.ts$|Suite\.ts$|kernelCompara|cortinaRef|fixture|Fixture|cenarios|perf|bench|probe/i;
const files=[]; const walk=(d)=>{for(const n of readdirSync(d)){const p=join(d,n); if(IGN.test(p)) continue; const st=statSync(p); if(st.isDirectory()) walk(p); else if(/\.(ts|tsx)$/.test(n)) files.push(p);}};
for (const d of process.argv.slice(3)) walk(d);
const out=[];
for (const f of files){
  const src=readFileSync(f,'utf8'); const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,f.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const rel=relative(process.cwd(),f);
  const reg=(node,raw,kind,s,e)=>{ const v=raw.trim(); if(!v) return; if(!/\s/.test(v) && /[_\-|:\[\]=#./]/.test(v)) return; if(/==|!=|&&|\|\|/.test(v)) return;
    const words=(v.toLowerCase().match(/[a-zà-ÿ]+/g)||[]); const hits=words.filter(w=>vocab.has(w)); if(!hits.length) return;
    if(!/\s/.test(v) && v[0]===v[0].toLowerCase()) return; // single lowercase word: likely key
    const p=node.parent; if(ts.isBinaryExpression(p)&&/=/.test(p.operatorToken.getText())) return; if(ts.isCaseClause(p)||ts.isLiteralTypeNode(p)) return;
    if(ts.isCallExpression(p) && /\.(includes|startsWith|has|get|test|match|split|replace)$/.test(p.expression.getText())) return;
    let q=p; for(let k=0;k<6&&q;k++){ if(ts.isObjectLiteralExpression(q)){ const names=q.properties.map(x=>x.name?x.name.getText().replace(/['"]/g,''):''); if(names.includes('en')&&names.includes('pt')) return; } if(ts.isPropertyAssignment(q)&&/^(pt|es|de|fr|it|pl)$/.test(q.name.getText().replace(/['"]/g,''))) return; if(ts.isConditionalExpression(q)&&/\bpt\b|lang === 'pt'/.test(q.condition.getText())) return; q=q.parent; }
    const {line}=sf.getLineAndCharacterOfPosition(s);
    out.push({file:rel,start:s,end:e,kind,raw,line:line+1,ctx:src.split('\n')[line].trim().slice(0,140)}); };
  const visit=(n)=>{
    if(ts.isJsxText(n)) reg(n,n.getText(sf),'jsx',n.getStart(sf),n.getEnd());
    else if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){ const p=n.parent; if(ts.isImportDeclaration(p)||ts.isExportDeclaration(p)) return; if(ts.isPropertyAssignment(p)&&p.name===n) return; if(ts.isJsxAttribute(p)&&p.name===n) return; if(ts.isCallExpression(p)&&['t','tr','tx','toolLabel'].includes(p.expression.getText(sf))) return; reg(n,n.text,'str',n.getStart(sf)+1,n.getEnd()-1); }
    else if(ts.isTemplateExpression(n)){ for(const part of [n.head,...n.templateSpans.map(x=>x.literal)]){ const s0=part.getStart(sf); const a=s0+1,b=part.kind===ts.SyntaxKind.TemplateTail?part.getEnd()-1:part.getEnd()-2; const raw=src.slice(a,b); if(raw.trim()) reg(part,raw,'tpl',a,b);} }
    ts.forEachChild(n,visit); };
  visit(sf);
}
writeFileSync(process.argv[2],JSON.stringify(out)); console.log(out.length);
