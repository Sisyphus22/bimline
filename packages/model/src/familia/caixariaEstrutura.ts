import { garantirCaixaria } from './caixaria.ts';
import { sincronizarCaixaria } from './caixariaCompilar.ts';
import { clonarSeguro } from './dependencias.ts';
import { LADOS_SAPATA } from './caixariaSapataCompilar.ts';
import { RECUO_GAVETA_INTERNA_MAX_MM } from './gavetaCaixa.ts';
import { motivoDistanciaPuxador, motivoIdFerragem, motivoSentidoPuxador } from './ferragensMoveis.ts';
import type { Familia } from './tipos.ts';
import {
  FOLHAS_GIRO_MAX,
  FOLHAS_GIRO_MIN,
  type EstruturaCaixa,
  type FerragensPadraoCaixaria,
  type FundoCaixa,
  type PreenchimentoVao,
  type RodapeCaixa,
  type TampoCaixa,
  type TamponamentoCaixa,
  type Vao,
} from './tiposCaixaria.ts';

const ESTRUTURAS_VALIDAS: readonly EstruturaCaixa[] = ['base_topo', 'laterais_passantes', 'sem_topo', 'aberta'];
const RODAPES_VALIDOS: readonly RodapeCaixa['tipo'][] = ['nenhum', 'recuado', 'pes', 'sapata', 'roldana'];
const SENTIDOS_SAPATA: readonly ('largura' | 'profundidade')[] = ['largura', 'profundidade'];
const PES_MODELO_VALIDO = /^[a-z0-9_]{1,64}$/;
const FUNDOS_VALIDOS: readonly FundoCaixa['tipo'][] = ['encaixado', 'pregado', 'espesso', 'nenhum'];

function numeroFinito(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Lista de lados da sapata: pelo menos um, só lados do conjunto, sem repetição. */
function validarLadosSapata(lados: unknown): string | null {
  if (!Array.isArray(lados)) return 'invalid plinth side';
  if (lados.length === 0) return 'choose at least one plinth side';
  if (!lados.every((lado) => (LADOS_SAPATA as readonly unknown[]).includes(lado))) return 'invalid plinth side';
  if (new Set(lados).size !== lados.length) return 'plinth side repeated';
  return null;
}

function encontrarVaoLocal(vao: Vao, vaoId: string): { vao: Vao } | null {
  if (vao.id === vaoId) return { vao };
  for (const f of vao.filhos ?? []) {
    if (!f) continue;
    const achado = encontrarVaoLocal(f, vaoId);
    if (achado) return achado;
  }
  return null;
}

function validarPreenchimento(p: PreenchimentoVao): string | null {
  if (!p || typeof p !== 'object') return 'invalid infill';
  switch (p.tipo) {
    case 'nenhum':
      return null;
    case 'porta': {
      if (!['giro_1', 'giro_2', 'giro_n', 'basculante', 'correr'].includes(p.estilo)) return 'invalid door style';
      if (p.estilo === 'giro_n' && !(Number.isInteger(p.folhas) && (p.folhas ?? 0) >= FOLHAS_GIRO_MIN && (p.folhas ?? 0) <= FOLHAS_GIRO_MAX)) {
        return `swing doors side by side: from ${FOLHAS_GIRO_MIN} a ${FOLHAS_GIRO_MAX} folhas`;
      }
      if (p.montagem !== 'sobreposta' && p.montagem !== 'embutida') return 'invalid door mounting';
      if (p.folga !== undefined && (!numeroFinito(p.folga) || p.folga < 0)) return 'invalid door gap';
      if (p.folhasCorrer !== undefined && (!Number.isInteger(p.folhasCorrer) || p.folhasCorrer < 2 || p.folhasCorrer > 8)) {
        return 'the number of sliding leaves must be between 2 and 8';
      }
      // Ferragens por imagem (E10).
      const erroPux = motivoIdFerragem(p.puxador, 'puxador');
      if (erroPux !== null) return erroPux;
      const erroDob = motivoIdFerragem(p.dobradica, 'hinge');
      if (erroDob !== null) return erroDob;
      const erroSentido = motivoSentidoPuxador(p.puxadorSentido);
      if (erroSentido !== null) return erroSentido;
      return motivoDistanciaPuxador(p.puxadorDistancia);
    }
    case 'gavetas': {
      if (!Number.isInteger(p.quantidade) || p.quantidade < 1 || p.quantidade > 24) {
        return 'the number of drawers must be a whole number between 1 and 24';
      }
      if (p.montagem !== 'sobreposta' && p.montagem !== 'embutida') return 'invalid drawer mounting';
      if (p.gavetoes !== undefined && (!Number.isInteger(p.gavetoes) || p.gavetoes < 0 || p.gavetoes > p.quantidade)) {
        return 'invalid number of large drawers';
      }
      if (p.folga !== undefined && (!numeroFinito(p.folga) || p.folga < 0)) return 'invalid drawer gap';
      if (p.interna !== undefined) {
        if (p.interna === null || typeof p.interna !== 'object') return 'invalid inner drawer';
        const { recuo, frenteBaixa } = p.interna;
        if (recuo !== undefined && (!numeroFinito(recuo) || recuo < 0 || recuo > RECUO_GAVETA_INTERNA_MAX_MM)) {
          return `inner drawer setback from 0 to ${RECUO_GAVETA_INTERNA_MAX_MM} mm`;
        }
        if (frenteBaixa !== undefined && typeof frenteBaixa !== 'boolean') return 'invalid inner drawer front';
      }
      // Ferragens por imagem (E10).
      const erroPuxG = motivoIdFerragem(p.puxador, 'puxador');
      if (erroPuxG !== null) return erroPuxG;
      const erroCor = motivoIdFerragem(p.corredica, 'runner');
      if (erroCor !== null) return erroCor;
      const erroSentidoG = motivoSentidoPuxador(p.puxadorSentido);
      if (erroSentidoG !== null) return erroSentidoG;
      return motivoDistanciaPuxador(p.puxadorDistancia);
    }
    case 'cabideiro': {
      if (p.alturaOffsetTopo !== undefined && (!numeroFinito(p.alturaOffsetTopo) || p.alturaOffsetTopo < 0)) {
        return 'invalid hanging rail height';
      }
      return null;
    }
    case 'ripado': {
      if (p.direcao !== 'vertical' && p.direcao !== 'horizontal') return 'invalid slat direction';
      if (!numeroFinito(p.larguraRipa) || p.larguraRipa <= 0) return 'the slat width must be greater than zero';
      if (!numeroFinito(p.espacamento) || p.espacamento < 0) return 'invalid slat spacing';
      if (p.profundidadeRipa !== undefined && (!numeroFinito(p.profundidadeRipa) || p.profundidadeRipa <= 0)) {
        return 'the slat depth must be greater than zero';
      }
      return null;
    }
    case 'sapateira': {
      if (!Number.isInteger(p.quantidade) || p.quantidade < 1 || p.quantidade > 32) {
        return 'the shoe rack count must be a whole number between 1 and 32';
      }
      if (p.inclinacaoGraus !== undefined && (!numeroFinito(p.inclinacaoGraus) || p.inclinacaoGraus < 0 || p.inclinacaoGraus > 60)) {
        return 'invalid shoe rack tilt';
      }
      return null;
    }
    default:
      return 'unknown infill type';
  }
}

/** Define ou remove (`tipo: 'nenhum'`) o preenchimento de um vão. */
export function preencherVao(f: Familia, vaoId: string, preenchimento: PreenchimentoVao): string | null {
  const erro = validarPreenchimento(preenchimento);
  if (erro !== null) return erro;

  const cx = garantirCaixaria(f);
  const achado = encontrarVaoLocal(cx.raiz, vaoId);
  if (!achado) return `space “${vaoId}” does not exist`;

  if (preenchimento.tipo === 'nenhum') {
    delete achado.vao.preenchimento;
  } else {
    achado.vao.preenchimento = clonarSeguro(preenchimento);
  }
  sincronizarCaixaria(f);
  return null;
}

/** Altera estrutura, rodapé, fundo e/ou as ferragens padrão do móvel. */
export function alterarEstruturaCaixaria(
  f: Familia,
  patch: {
    estrutura?: EstruturaCaixa;
    rodape?: Partial<RodapeCaixa>;
    fundo?: Partial<FundoCaixa>;
    /** E10: `null` limpa o padrão de ferragens do móvel (volta tudo ao catálogo embutido). */
    ferragens?: FerragensPadraoCaixaria | null;
  },
): string | null {
  if (!patch || typeof patch !== 'object') return 'invalid change';
  const cx = garantirCaixaria(f);

  const novaEstrutura = patch.estrutura ?? cx.estrutura;
  if (!ESTRUTURAS_VALIDAS.includes(novaEstrutura)) return `invalid structure: “${String(novaEstrutura)}”`;

  const novoRodape: RodapeCaixa = { ...cx.rodape, ...patch.rodape };
  if (!RODAPES_VALIDOS.includes(novoRodape.tipo)) return `invalid kickboard type: “${String(novoRodape.tipo)}”`;
  if (!numeroFinito(novoRodape.altura) || novoRodape.altura < 0) return 'invalid kickboard height';
  if (!numeroFinito(novoRodape.recuo) || novoRodape.recuo < 0) return 'invalid kickboard setback';
  const camposPes: Array<[keyof RodapeCaixa, string]> = [
    ['pesAfastamento', 'foot setback'],
    ['pesPassoLargura', 'foot spacing along the width'],
    ['pesPassoProfundidade', 'foot spacing along the depth'],
    ['pesLado', 'foot side'],
  ];
  for (const [campo, rotulo] of camposPes) {
    const v = novoRodape[campo];
    if (v !== undefined && (!numeroFinito(v) || v <= 0)) return `${rotulo} invalid`;
  }
  if (novoRodape.sapataSentido !== undefined && !SENTIDOS_SAPATA.includes(novoRodape.sapataSentido)) return 'invalid plinth direction';
  if (novoRodape.sapataLados !== undefined) {
    const erroLados = validarLadosSapata(novoRodape.sapataLados);
    if (erroLados !== null) return erroLados;
  }
  if (novoRodape.pesModelo !== undefined && (typeof novoRodape.pesModelo !== 'string' || !PES_MODELO_VALIDO.test(novoRodape.pesModelo))) {
    return 'invalid foot model';
  }

  const novoFundo: FundoCaixa = { ...cx.fundo, ...patch.fundo };
  if (!FUNDOS_VALIDOS.includes(novoFundo.tipo)) return `invalid back type: “${String(novoFundo.tipo)}”`;
  if (!numeroFinito(novoFundo.espessura) || (novoFundo.tipo !== 'nenhum' && novoFundo.espessura <= 0) || novoFundo.espessura < 0) {
    return 'invalid back thickness';
  }
  if (!numeroFinito(novoFundo.recuo) || novoFundo.recuo < 0) return 'invalid back setback';

  // Ferragens padrão do móvel (E10): ids do catálogo, sentido e distância; `null` limpa o bloco inteiro.
  const patchFer = patch.ferragens;
  let novasFerragens: FerragensPadraoCaixaria | undefined;
  if (patchFer === null) novasFerragens = undefined;
  else if (patchFer !== undefined) {
    if (!patchFer || typeof patchFer !== 'object') return 'invalid furniture hardware';
    for (const campo of ['puxadorPorta', 'puxadorGaveta', 'dobradica', 'corredica'] as const) {
      const motivo = motivoIdFerragem(patchFer[campo], campo === 'dobradica' ? 'hinge' : campo === 'corredica' ? 'runner' : 'puxador');
      if (motivo !== null) return motivo;
    }
    const motivoSentidoP = motivoSentidoPuxador(patchFer.puxadorSentidoPorta);
    if (motivoSentidoP !== null) return motivoSentidoP;
    const motivoSentidoG = motivoSentidoPuxador(patchFer.puxadorSentidoGaveta);
    if (motivoSentidoG !== null) return motivoSentidoG;
    const motivoDist = motivoDistanciaPuxador(patchFer.puxadorDistancia);
    if (motivoDist !== null) return motivoDist;
    novasFerragens = { ...cx.ferragens, ...patchFer };
  } else novasFerragens = cx.ferragens;

  cx.estrutura = novaEstrutura;
  cx.rodape = novoRodape;
  cx.fundo = novoFundo;
  if (novasFerragens === undefined) delete cx.ferragens;
  else cx.ferragens = novasFerragens;
  sincronizarCaixaria(f);
  return null;
}

/** Define ou remove (`null`) o tampo da caixaria. */
export function definirTampoCaixaria(f: Familia, tampo: TampoCaixa | null): string | null {
  if (tampo !== null) {
    if (!tampo || typeof tampo !== 'object') return 'invalid top';
    if (!numeroFinito(tampo.espessura) || tampo.espessura <= 0) return 'the top thickness must be greater than zero';
    for (const campo of [tampo.avancoFrente, tampo.avancoEsq, tampo.avancoDir, tampo.avancoFundo]) {
      if (!numeroFinito(campo)) return 'invalid top overhang';
    }
    if (tampo.espessuraMoldura !== undefined && (!numeroFinito(tampo.espessuraMoldura) || tampo.espessuraMoldura <= 0)) {
      return 'invalid frame thickness';
    }
    if (tampo.recorte) {
      if (!numeroFinito(tampo.recorte.largura) || tampo.recorte.largura <= 0) return 'invalid cut-out width';
      if (!numeroFinito(tampo.recorte.profundidade) || tampo.recorte.profundidade <= 0) return 'invalid cut-out depth';
      if (tampo.recorte.dx !== undefined && !numeroFinito(tampo.recorte.dx)) return 'invalid cut-out X offset';
      if (tampo.recorte.dy !== undefined && !numeroFinito(tampo.recorte.dy)) return 'invalid cut-out Y offset';
    }
  }

  const cx = garantirCaixaria(f);
  if (tampo === null) delete cx.tampo;
  else cx.tampo = clonarSeguro(tampo);
  sincronizarCaixaria(f);
  return null;
}

/** Define ou remove (`null`) os tamponamentos externos da caixaria. */
export function definirTamponamentosCaixaria(f: Familia, tamponamentos: TamponamentoCaixa | null): string | null {
  if (tamponamentos !== null) {
    if (!tamponamentos || typeof tamponamentos !== 'object') return 'invalid cladding';
    if (tamponamentos.espessura !== undefined && (!numeroFinito(tamponamentos.espessura) || tamponamentos.espessura <= 0)) {
      return 'the cladding thickness must be greater than zero';
    }
    if (tamponamentos.avancoFrente !== undefined && (!numeroFinito(tamponamentos.avancoFrente) || tamponamentos.avancoFrente < 0)) {
      return 'invalid cladding front overhang';
    }
  }

  const cx = garantirCaixaria(f);
  if (tamponamentos === null) delete cx.tamponamentos;
  else cx.tamponamentos = clonarSeguro(tamponamentos);
  sincronizarCaixaria(f);
  return null;
}

/** Marca uma peça `cx_*` como editada manualmente para não ser sobrescrita ao sincronizar. */
export function desvincularPecaCaixaria(f: Familia, pecaId: string): void {
  const cx = garantirCaixaria(f);
  if (!pecaId.startsWith('cx_')) return;
  const lista = cx.pecasDesvinculadas ?? [];
  if (!lista.includes(pecaId)) {
    cx.pecasDesvinculadas = [...lista, pecaId];
  }
}

/** Remove `pecaId` da lista de desvinculadas e re-sincroniza a caixaria. */
export function revincularPecaCaixaria(f: Familia, pecaId: string): void {
  const cx = f.caixaria;
  if (!cx?.pecasDesvinculadas) return;
  const filtrada = cx.pecasDesvinculadas.filter((id) => id !== pecaId);
  if (filtrada.length === 0) delete cx.pecasDesvinculadas;
  else cx.pecasDesvinculadas = filtrada;
  sincronizarCaixaria(f);
}
