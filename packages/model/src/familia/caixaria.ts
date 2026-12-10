import { conectoresDe } from './biblioteca/conectores.ts';
import { ehPreenchimentoDeFolha, empurrarPreenchimentoParaFilhos } from './caixariaNormalizar.ts';
import {
  CHAPAS_CAIXARIA,
  avaliarAfim,
  calcularCaixaRaizAfim,
  criarCaixariaPadrao,
  dividirIntervaloAfim,
  sincronizarCaixaria,
  type CaixaAfim,
} from './caixariaCompilar.ts';
import { FAMILIA_FORMATO, FAMILIA_VERSAO, LIMITES, type Familia } from './tipos.ts';
import type {
  Caixaria,
  DivisaoItem,
  EstruturaCaixa,
  ModoDivisao,
  Vao,
} from './tiposCaixaria.ts';

/*
 * Modelo e operações de edição da árvore de Caixaria paramétrica (ADR 0049).
 * Todas as operações de edição devolvem `null` quando bem-sucedidas ou motivo em português
 * (sem alterar a família em caso de erro) e executam `sincronizarCaixaria(f)` ao finalizar.
 */

const ESTRUTURAS_VALIDAS: readonly EstruturaCaixa[] = ['base_topo', 'laterais_passantes', 'sem_topo', 'aberta'];
const MODOS_VALIDOS: readonly ModoDivisao[] = ['proporcional', 'fixo_inicio', 'fixo_fim'];

const ID_PADRAO_CAIXARIA = 'fam_caixaria';
const ID_CAIXARIA_VALIDO = /^[a-z0-9_-]+$/;

function numeroFinito(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Id pedido pelo chamador, quando é texto de 1 a 64 caracteres só com `[a-z0-9_-]`; caso contrário, o padrão. */
function idDeCaixaria(id: unknown): string {
  return typeof id === 'string' && id.length > 0 && id.length <= 64 && ID_CAIXARIA_VALIDO.test(id) ? id : ID_PADRAO_CAIXARIA;
}

/** Cria uma nova `Familia` paramétrica inicializada com caixaria pronta e validável. */
export function criarFamiliaCaixaria(opcoes?: {
  nome?: string;
  L?: number;
  A?: number;
  P?: number;
  estrutura?: EstruturaCaixa;
  /** Id da família (`fam_caixaria` sem ele; id inválido também cai no padrão). */
  id?: string;
}): Familia {
  const L = numeroFinito(opcoes?.L) && opcoes.L > 0 ? opcoes.L : 800;
  const A = numeroFinito(opcoes?.A) && opcoes.A > 0 ? opcoes.A : 720;
  const P = numeroFinito(opcoes?.P) && opcoes.P > 0 ? opcoes.P : 560;
  const estrutura = opcoes?.estrutura && ESTRUTURAS_VALIDAS.includes(opcoes.estrutura)
    ? opcoes.estrutura
    : 'base_topo';
  const nomeBruto = opcoes?.nome?.trim() || 'Parametric carcass';
  const nome = nomeBruto.slice(0, LIMITES.nome);

  const familia: Familia = {
    formato: FAMILIA_FORMATO,
    versao: FAMILIA_VERSAO,
    id: idDeCaixaria(opcoes?.id),
    nome,
    categoria: 'marcenaria',
    descricao: 'Parametric carcass module with a tree of spaces, shelves, dividers and infills.',
    unidade: 'mm',
    hospedagem: 'nivel',
    origem: 'canto',
    parametros: [
      { id: 'L', nome: 'Width', tipo: 'comprimento', escopo: 'instancia', padrao: L, min: Math.min(200, L), max: Math.max(3000, L), passo: 10, grupo: 'Dimensions' },
      { id: 'A', nome: 'Height', tipo: 'comprimento', escopo: 'instancia', padrao: A, min: Math.min(200, A), max: Math.max(3000, A), passo: 10, grupo: 'Dimensions' },
      { id: 'P', nome: 'Depth', tipo: 'comprimento', escopo: 'instancia', padrao: P, min: Math.min(150, P), max: Math.max(1200, P), passo: 10, grupo: 'Dimensions' },
      { id: 'corpo', nome: 'Carcass board', tipo: 'chapa', escopo: 'tipo', padrao: 'mdf18', grupo: 'Material', opcoes: CHAPAS_CAIXARIA },
      { id: 'esp', nome: 'Carcass thickness', tipo: 'numero', escopo: 'tipo', padrao: 0, formula: 'corpo.esp', grupo: 'Derivados' },
      { id: 'mat_porta', nome: 'Door material', tipo: 'material', escopo: 'tipo', padrao: 'mdf18', grupo: 'Material' },
      { id: 'mat_tampo', nome: 'Top material', tipo: 'material', escopo: 'tipo', padrao: 'mdf25', grupo: 'Material' },
      { id: 'mat_fundo', nome: 'Back material', tipo: 'material', escopo: 'tipo', padrao: 'mdf6', grupo: 'Material' },
    ],
    planos: [
      { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
      { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'L' },
      { id: 'pFrente', nome: 'Front', eixo: 'y', posicao: '0' },
      { id: 'pFundo', nome: 'Back', eixo: 'y', posicao: 'P' },
      { id: 'pBase', nome: 'Base', eixo: 'z', posicao: '0' },
      { id: 'pTopo', nome: 'Top', eixo: 'z', posicao: 'A' },
    ],
    pecas: [],
    aninhados: [],
    ferragens: [],
    conectores: conectoresDe('base'),
    caixaria: criarCaixariaPadrao(estrutura),
    tipos: [
      { id: 'P600', nome: 'Module 600', valores: { L: 600 } },
      { id: 'P800', nome: 'Module 800', valores: { L: 800 } },
      { id: 'P1200', nome: 'Module 1200', valores: { L: 1200 } },
    ],
    tipoPadrao: 'P800',
  };

  sincronizarCaixaria(familia);
  return familia;
}

/** Garante que `f.caixaria` esteja inicializada e a devolve. */
export function garantirCaixaria(f: Familia): Caixaria {
  if (!f.caixaria || typeof f.caixaria !== 'object' || !f.caixaria.raiz) {
    f.caixaria = criarCaixariaPadrao();
  }
  return f.caixaria;
}

/** Busca um vão na árvore pelo `vaoId`, devolvendo também seu pai e índice. */
export function encontrarVao(
  raiz: Vao,
  vaoId: string,
): { vao: Vao; pai: Vao | null; indiceNoPai: number } | null {
  if (!raiz || typeof raiz !== 'object') return null;
  if (raiz.id === vaoId) return { vao: raiz, pai: null, indiceNoPai: -1 };
  const filhos = raiz.filhos;
  if (!Array.isArray(filhos)) return null;
  for (let i = 0; i < filhos.length; i++) {
    const filho = filhos[i];
    if (!filho) continue;
    if (filho.id === vaoId) return { vao: filho, pai: raiz, indiceNoPai: i };
    const achado = encontrarVao(filho, vaoId);
    if (achado) return { vao: achado.vao, pai: achado.pai, indiceNoPai: achado.indiceNoPai };
  }
  return null;
}

function coletarIds(raiz: Vao): { vaos: Set<string>; itens: Set<string> } {
  const vaos = new Set<string>();
  const itens = new Set<string>();
  const visitar = (v: Vao): void => {
    vaos.add(v.id);
    if (v.divisao) {
      for (const item of v.divisao.itens) itens.add(item.id);
    }
    for (const f of v.filhos ?? []) visitar(f);
  };
  visitar(raiz);
  return { vaos, itens };
}

function gerarId(prefixo: string, usados: Set<string>): string {
  let n = 1;
  while (usados.has(`${prefixo}${n}`)) n++;
  const id = `${prefixo}${n}`;
  usados.add(id);
  return id;
}

function validarItemDivisao(modo: ModoDivisao, valor: number, recuoFrente?: number): string | null {
  if (!MODOS_VALIDOS.includes(modo)) return `invalid division mode: “${String(modo)}”`;
  if (!numeroFinito(valor)) return 'the division value must be a finite number';
  if (modo === 'proporcional') {
    if (valor <= 0 || valor >= 1) return 'a proportional fraction must be between 0 and 1';
  } else if (valor <= 0) {
    return 'a fixed distance must be greater than zero';
  }
  if (recuoFrente !== undefined && (!numeroFinito(recuoFrente) || recuoFrente < -500 || recuoFrente > 1000)) {
    return 'front overhang/setback must be between -500 and 1000 mm';
  }
  return null;
}

function dimensaoPadrao(f: Familia, id: 'L' | 'A' | 'P', fallback: number): number {
  const p = f.parametros?.find((x) => x.id === id);
  return p && typeof p.padrao === 'number' && Number.isFinite(p.padrao) ? p.padrao : fallback;
}

function espPadrao(f: Familia): number {
  const corpo = f.parametros?.find((x) => x.id === 'corpo');
  const op = corpo?.opcoes?.find((o) => o.valor === corpo.padrao);
  return op && typeof op.esp === 'number' && Number.isFinite(op.esp) ? op.esp : 18;
}

function encontrarCaixaAfimDoVao(raiz: Vao, caixa: CaixaAfim, alvoId: string): CaixaAfim | null {
  if (raiz.id === alvoId) return caixa;
  const div = raiz.divisao;
  const filhos = raiz.filhos;
  if (!div || !filhos || filhos.length !== div.itens.length + 1) return null;
  if (div.eixo === 'z') {
    const { intervalos } = dividirIntervaloAfim(caixa.z0, caixa.z1, div.itens);
    for (let i = 0; i < filhos.length; i++) {
      const [z0, z1] = intervalos[i]!;
      const res = encontrarCaixaAfimDoVao(filhos[i]!, { ...caixa, z0, z1 }, alvoId);
      if (res) return res;
    }
  } else {
    const { intervalos } = dividirIntervaloAfim(caixa.x0, caixa.x1, div.itens);
    for (let i = 0; i < filhos.length; i++) {
      const [x0, x1] = intervalos[i]!;
      const res = encontrarCaixaAfimDoVao(filhos[i]!, { ...caixa, x0, x1 }, alvoId);
      if (res) return res;
    }
  }
  return null;
}

function posicaoEstimadaItem(
  f: Familia,
  cx: Caixaria,
  vaoId: string,
  eixo: 'x' | 'z',
  itens: readonly DivisaoItem[],
): number[] {
  const info = calcularCaixaRaizAfim(cx);
  const caixa = encontrarCaixaAfimDoVao(cx.raiz, info.raiz, vaoId) ?? info.raiz;
  const dim = eixo === 'x' ? dimensaoPadrao(f, 'L', 800) : dimensaoPadrao(f, 'A', 720);
  const esp = espPadrao(f);
  const [a, b] = eixo === 'x' ? [caixa.x0, caixa.x1] : [caixa.z0, caixa.z1];
  const { posicoes } = dividirIntervaloAfim(a, b, itens);
  return posicoes.map((p) => avaliarAfim(p, dim, esp));
}

/** Divide um vão com uma prateleira (`'z'`) ou divisória (`'x'`). */
export function dividirVao(
  f: Familia,
  vaoId: string,
  eixo: 'x' | 'z',
  modo: ModoDivisao,
  valor: number,
  recuoFrente?: number,
): string | null {
  if (eixo !== 'x' && eixo !== 'z') return `invalid axis: “${String(eixo)}”`;
  const erroItem = validarItemDivisao(modo, valor, recuoFrente);
  if (erroItem !== null) return erroItem;

  const cx = garantirCaixaria(f);
  const achado = encontrarVao(cx.raiz, vaoId);
  if (!achado) return `space “${vaoId}” does not exist`;
  const { vao } = achado;

  if (vao.divisao && vao.divisao.eixo !== eixo) {
    return 'this space is already divided on the other axis; divide one of the sub-spaces';
  }

  const ids = coletarIds(cx.raiz);
  const itemId = gerarId('d', ids.itens);
  const novoItem: DivisaoItem = recuoFrente !== undefined
    ? { id: itemId, modo, valor, recuoFrente }
    : { id: itemId, modo, valor };

  if (!vao.divisao) {
    const idA = gerarId('v', ids.vaos);
    const idB = gerarId('v', ids.vaos);
    vao.divisao = { eixo, itens: [novoItem] };
    vao.filhos = [{ id: idA }, { id: idB }];
    empurrarPreenchimentoParaFilhos(vao);
  } else {
    const antigos = vao.divisao.itens;
    const candidatos = [...antigos, novoItem];
    const posicoes = posicaoEstimadaItem(f, cx, vaoId, eixo, candidatos);
    const posNovo = posicoes[posicoes.length - 1]!;
    let indiceInsercao = antigos.length;
    for (let i = 0; i < antigos.length; i++) {
      if (posNovo < posicoes[i]!) {
        indiceInsercao = i;
        break;
      }
    }
    vao.divisao.itens.splice(indiceInsercao, 0, novoItem);
    const filhos = vao.filhos ?? [];
    const novoFilho: Vao = { id: gerarId('v', ids.vaos) };
    // O novo filho copia o preenchimento do irmão imediatamente anterior quando é de folha (gavetas etc.).
    const anterior = filhos[indiceInsercao]?.preenchimento;
    if (ehPreenchimentoDeFolha(anterior)) novoFilho.preenchimento = structuredClone(anterior);
    filhos.splice(indiceInsercao + 1, 0, novoFilho);
    vao.filhos = filhos;
  }

  sincronizarCaixaria(f);
  return null;
}

/** Divide um vão em `partes` iguais ao longo de `eixo`. */
export function dividirVaoEmIguais(
  f: Familia,
  vaoId: string,
  eixo: 'x' | 'z',
  partes: number,
  recuoFrente?: number,
): string | null {
  if (eixo !== 'x' && eixo !== 'z') return `invalid axis: “${String(eixo)}”`;
  if (!Number.isInteger(partes) || partes < 2 || partes > 32) {
    return 'the number of parts must be a whole number between 2 and 32';
  }
  if (recuoFrente !== undefined && (!numeroFinito(recuoFrente) || recuoFrente < -500 || recuoFrente > 1000)) {
    return 'front overhang/setback must be between -500 and 1000 mm';
  }

  const cx = garantirCaixaria(f);
  const achado = encontrarVao(cx.raiz, vaoId);
  if (!achado) return `space “${vaoId}” does not exist`;
  const { vao } = achado;

  const ids = coletarIds(cx.raiz);
  const itens: DivisaoItem[] = [];
  for (let k = 1; k < partes; k++) {
    const item: DivisaoItem = { id: gerarId('d', ids.itens), modo: 'proporcional', valor: k / partes };
    if (recuoFrente !== undefined) item.recuoFrente = recuoFrente;
    itens.push(item);
  }
  const filhos: Vao[] = [];
  for (let k = 0; k < partes; k++) {
    filhos.push({ id: gerarId('v', ids.vaos) });
  }

  vao.divisao = { eixo, itens };
  vao.filhos = filhos;
  empurrarPreenchimentoParaFilhos(vao);
  sincronizarCaixaria(f);
  return null;
}

/** Altera modo, valor ou recuo frontal de uma prateleira/divisória existente. */
export function alterarDivisaoItem(
  f: Familia,
  vaoId: string,
  itemId: string,
  patch: Partial<DivisaoItem>,
): string | null {
  const cx = garantirCaixaria(f);
  const achado = encontrarVao(cx.raiz, vaoId);
  if (!achado) return `space “${vaoId}” does not exist`;
  const { vao } = achado;
  if (!vao.divisao) return `space “${vaoId}” has no division`;

  const item = vao.divisao.itens.find((it) => it.id === itemId);
  if (!item) return `division item “${itemId}” does not exist`;

  const modo = patch.modo ?? item.modo;
  const valor = patch.valor ?? item.valor;
  const recuoFrente = Object.prototype.hasOwnProperty.call(patch, 'recuoFrente')
    ? patch.recuoFrente
    : item.recuoFrente;
  const erro = validarItemDivisao(modo, valor, recuoFrente);
  if (erro !== null) return erro;

  item.modo = modo;
  item.valor = valor;
  if (recuoFrente === undefined) delete item.recuoFrente;
  else item.recuoFrente = recuoFrente;

  sincronizarCaixaria(f);
  return null;
}

/** Remove a divisão e todos os sub-vãos de `vaoId`. */
export function removerDivisao(f: Familia, vaoId: string): string | null {
  const cx = garantirCaixaria(f);
  const achado = encontrarVao(cx.raiz, vaoId);
  if (!achado) return `space “${vaoId}” does not exist`;
  const { vao } = achado;
  if (!vao.divisao) return `space “${vaoId}” has no division`;

  delete vao.divisao;
  delete vao.filhos;
  sincronizarCaixaria(f);
  return null;
}


/** Localiza a divisão e o vão dono de uma peça gerada (`cx_prat_*` ou `cx_div_*`). */
export function encontrarDivisaoPorPecaId(
  raiz: Vao,
  pecaId: string,
): { vaoId: string; eixo: 'x' | 'z'; item: DivisaoItem } | null {
  if (!raiz || typeof raiz !== 'object') return null;
  if (raiz.divisao) {
    const prefixo = raiz.divisao.eixo === 'z' ? 'cx_prat_' : 'cx_div_';
    for (const item of raiz.divisao.itens) {
      const limpo = item.id.replace(/[^A-Za-z0-9_]/g, '_') || 'x';
      if (`${prefixo}${limpo}` === pecaId) {
        return { vaoId: raiz.id, eixo: raiz.divisao.eixo, item };
      }
    }
  }
  for (const filho of raiz.filhos ?? []) {
    if (!filho) continue;
    const achado = encontrarDivisaoPorPecaId(filho, pecaId);
    if (achado) return achado;
  }
  return null;
}

export {
  preencherVao,
  alterarEstruturaCaixaria,
  definirTampoCaixaria,
  definirTamponamentosCaixaria,
  desvincularPecaCaixaria,
  revincularPecaCaixaria,
} from './caixariaEstrutura.ts';
export { removerPecaCaixaria, removerItemDivisao } from './caixariaRemocao.ts';
