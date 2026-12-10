import ts from 'typescript';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const RAIZ = process.cwd();
const DIRS = process.argv.slice(3).length ? process.argv.slice(3) : ['apps/web/src'];
const OUT = process.argv[2];
const IGN = /(^|[\\/])(i18n|node_modules|dist|langs)([\\/]|$)|\.test\.|\.spec\.|[\\/]i18n[A-Za-z]*\.ts$|Suite\.ts$/;
const files=[]; const walk=(d)=>{for(const n of readdirSync(d)){const p=join(d,n); if(IGN.test(p)) continue; const st=statSync(p); if(st.isDirectory()) walk(p); else if(/\.(ts|tsx)$/.test(n)) files.push(p);}};
for (const d of DIRS) walk(join(RAIZ,d));
const PT2 = /(^|[^A-Za-zÀ-ÿ0-9.])(de|da|do|dos|das|em|na|nas|nos|com|sem|para|pelo|pela|pelos|pelas|ao|aos|não|uma|um|ou|é|já|só|que|faltam|falta|desfaz|refaz|clique|arraste|escolha|selecione|digite|feche|abra|mova|gire|cancela|conclui|espelhos?|paredes?|portas?|janelas?|pisos?|lajes?|escadas?|rampas?|níveis|vistas?|cortes?|plantas?|telhados?|forros?|tipos?|famílias?|camadas?|peças?|módulos?|gavetas?|vãos?|lances?|patamar|degraus?|corrimãos?|pilares?|vigas?|sapatas?|ambientes?|cotas?|linhas?|pontos?|arestas?|croqui|contorno|largura|altura|comprimento|espessura|nenhum|nenhuma|todos|todas|este|esta|isso|aqui|agora|depois|antes|ainda|também|então|quando|onde|como|cada|outro|outra|novo|nova|ficou|fica|ficam|precisa|pode|deve|vale|valem|tem|têm|há|foi|foram|está|estão|ser|sendo|sobre|entre|até|desde|lado|frente|fundo|topo|base|centro|eixo|face|ponta|canto|fim|início|mín|máx|padrão|nome|valor|ângulo|cor|texto|grade|nível|sentido|abertura|folha|folhas|batente|caixilho|vidro|madeira|alumínio|chapa|ferragem|móvel|móveis|terreno|lote|massa|prancha|pranchas|etiqueta|etiquetas|tabela|tabelas|arquivo|projeto|selecionado|selecionada|selecionados|inválido|inválida|ausente|existe|encontrado|encontrada)(?=$|[^A-Za-zÀ-ÿ0-9])/i;
const PT = /\b(não|com|sem|para|pelo|pela|dos|das|uma|um|vista|planta|prancha|nível|ambiente|parede|porta|janela|telhado|forro|laje|piso|escada|rampa|cota|etiqueta|selecionar|aplicar|editar|fechar|abrir|salvar|cancelar|excluir|remover|adicionar|novo|nova|nenhum|nenhuma|todos|todas|mais|menos|entre|sobre|abaixo|acima|esquerda|direita|centro|largura|altura|comprimento|espessura|área|perímetro|tipo|família|camada|mover|copiar|colar|desfazer|refazer|confirmar|contínuo|tracejado|visível|oculto|bloqueado|salvo|carregando|erro|aviso|preencha|selecione|digite|clique|arraste|duplo|do|da|no|na|em|ou|ao|os|as|é|está|ser|pode|deve|quando|cada|esta|este|isso|aqui|vazio|padrão|nome|valor|ângulo|cor|linha|texto|lado|base|topo|ponto|peça|módulo|frente|caixa)\b/i;
const ACC = /[ãõçáéíóúâêôàèìòù]/i;
const out=[];
const condPt = (n)=>{ // inside ternary whose condition mentions pt
  let c=n.parent; let child=n;
  for(let k=0;k<6&&c;k++){ if(ts.isConditionalExpression(c) && (child===c.whenTrue||child===c.whenFalse)){ const t=c.condition.getText(); if(/\bpt\b|isPt|emPt|lang\s*===?\s*'pt'|'pt'\s*===?|PT\b|ptBr/.test(t)) return true; } child=c; c=c.parent; }
  return false; };
const underPtKey=(n)=>{ let c=n.parent; for(let k=0;k<8&&c;k++){ if(ts.isPropertyAssignment(c)){ const nm=c.name.getText().replace(/['"]/g,''); if(/^(pt|ptBR|pt_BR|PT)$/.test(nm)) return true; } c=c.parent; } return false; };
const multiLang=(n)=>{ let c=n.parent; for(let k=0;k<6&&c;k++){ if(ts.isObjectLiteralExpression(c)){ const names=c.properties.map(q=>q.name?q.name.getText().replace(/['"]/g,''):''); if(names.includes('en')||names.includes('fr')||names.includes('es')) return true; } c=c.parent; } return false; };
const isKeyUse=(n)=>{ const p=n.parent; if(ts.isBinaryExpression(p) && /===|!==|==|!=/.test(p.operatorToken.getText())) return true; if(ts.isCaseClause(p)) return true; if(ts.isLiteralTypeNode(p)) return true; if(ts.isElementAccessExpression(p)) return true; if(ts.isCallExpression(p)){ const e=p.expression.getText(); if(/\.(includes|startsWith|endsWith|has|get|indexOf|test|match|split|replace)$/.test(e)) return true; } return false; };
const attrName=(n)=>{ let p=n.parent; if(ts.isJsxExpression(p)) p=p.parent; if(ts.isJsxAttribute(p)) return p.name.getText(); return null; };
for (const f of files){
  const src=readFileSync(f,'utf8'); const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,f.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const rel=relative(RAIZ,f).replaceAll('\\','/');
  const reg=(node,raw,kind,start,end)=>{ const v=raw.replace(/\s+/g,' ').trim(); if(!v) return; if(!/[A-Za-zÀ-ÿ]/.test(v)) return; if(!(ACC.test(v)||PT2.test(v))) return;
    if(/^[a-z0-9_.:\-\[\]=]+$/i.test(v) && !ACC.test(v) && !PT2.test(v)) return; if(/^[a-z]+([A-Z][a-z0-9]*)+$/.test(v)) return;
    if(condPt(node)||underPtKey(node)||multiLang(node)) return; if(/kernelCompara|cortinaRef[\\/]casos|[\\/]debug[\\/]|Experimentos|perf|bench/i.test(rel)) return; if(isKeyUse(node)) return;
    const an=attrName(node); if(an && /^(className|id|htmlFor|data-|key|type|name|role|value|ref|style)/.test(an)) return;
    const {line}=sf.getLineAndCharacterOfPosition(start);
    out.push({file:rel,start,end,kind,raw,line:line+1,ctx:src.split('\n')[line].trim().slice(0,160)}); };
  const visit=(node)=>{
    if (ts.isJsxText(node)) { reg(node,node.getText(sf),'jsx',node.getStart(sf),node.getEnd()); }
    else if (ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)){ const p=node.parent;
      if(ts.isImportDeclaration(p)||ts.isExportDeclaration(p)) return; if(ts.isPropertyAssignment(p)&&p.name===node) return; if(ts.isPropertySignature(p)||ts.isTypeLiteralNode(p)||ts.isLiteralTypeNode(p)) return;
      if(ts.isJsxAttribute(p)&&p.name===node) return;
      if(ts.isCallExpression(p) && ['t','tr','useT','toolLabel','require'].includes(p.expression.getText(sf))) return;
      reg(node,node.text,'str',node.getStart(sf)+1,node.getEnd()-1); }
    else if (ts.isTemplateExpression(node)) {
      for (const part of [node.head,...node.templateSpans.map(s=>s.literal)]) {
        const s0=part.getStart(sf); const txt=part.getText(sf); // includes ` or } and ${ or `
        const inner = part.kind===ts.SyntaxKind.TemplateHead? [s0+1, part.getEnd()-2] : part.kind===ts.SyntaxKind.TemplateTail ? [s0+1, part.getEnd()-1] : [s0+1, part.getEnd()-2];
        const raw=src.slice(inner[0],inner[1]); if(raw.trim()) reg(part,raw,'tpl',inner[0],inner[1]);
      }
    }
    ts.forEachChild(node,visit); };
  visit(sf);
}
writeFileSync(OUT, JSON.stringify(out,null,1)); console.log(out.length,'candidates in',new Set(out.map(o=>o.file)).size,'files');
