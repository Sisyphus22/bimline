/*
 * Fonte de luz artificial da família (`LUMINARIA §2`). Bloco OPCIONAL `Familia.luz`: família sem ele (todas as que já
 * existem) continua idêntica ao abrir e salvar — nada é gravado, nada é validado.
 *
 * Unidades na família, como o usuário lê no catálogo: fluxo em lúmens (lm), temperatura de cor em kelvin (K), ângulos do
 * units-ok: comentario tecnico sobre unidade de catalogo e contrato de cena
 * cone em graus (°) e tamanhos em milímetros (mm). A conversão para o contrato de cena (`cd`, `cd/m²`) é da exportação
 * (`LUMINARIA §3`), não daqui.
 *
 * Parâmetros por instância: `Component.values` pode trazer as chaves reservadas `luz.*` (qualquer valor fora da faixa é
 * ignorado e vale o da família). Funções puras: nunca alteram a família nem os valores recebidos.
 */

import { ehObjeto } from './familia/validarComum.ts';
import { PERFIS_DE_LUZ, parsearIes, type PerfilDeLuz } from './iesParser.ts';

export type TipoFonteDeLuz = 'pontual' | 'spot' | 'hemisferica' | 'area';
export type FormaFonteDeLuz = 'retangulo' | 'linha' | 'disco' | 'esfera';
export type ModoCorFonteDeLuz = 'kelvin' | 'rgb';

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** Bloco `luz` da família, exatamente como em `LUMINARIA §2`. */
export interface FonteDeLuz {
  tipo: TipoFonteDeLuz;
  /** Só em `area` (esfera também vale para `pontual`, com `tamanhoMm.raio`). */
  forma?: FormaFonteDeLuz;
  /** Kelvin de 1000 a 12000; rgb no formato `#rrggbb`. */
  cor: { modo: ModoCorFonteDeLuz; kelvin?: number; rgb?: string };
  /** Lúmens (padrão da família; a instância pode sobrescrever). */
  fluxoLm: number;
  /** Raio de influência (m); ausente = derivado. */
  alcanceM?: number;
  /** Spot: feixe interno e externo em graus. */
  conesGraus?: { interno: number; externo: number };
  /** Área/esfera: medidas em mm. */
  tamanhoMm?: { largura: number; altura?: number; raio?: number };
  projetaSombra: boolean;
  /** LM-63: caminho relativo + hash (como o HDRI). */
  ies?: { caminho: string; hash: string };
  /** Perfil fotométrico embutido (`G-luminarias`); ausente = distribuição padrão por tipo/cone. */
  perfil?: PerfilDeLuz;
  /** Conteúdo textual `.ies` importado pelo usuário (sobrepõe o perfil embutido quando válido). */
  iesTexto?: string;
  /** Mostra a lâmpada/difusor iluminado em HDR quando acesa (`true` = entra no bloom e reflexo). */
  lampadaVisivel?: boolean;
  /** Cor sRGB `#rrggbb` do difusor aceso quando diferente da temperatura da luz. */
  corDifusor?: string;
  /** Origem da luz dentro da família. */
  posicaoLocalMm?: { x: number; y: number; z: number };
  /** Eixo do feixe (padrão −Z: para baixo). */
  direcaoLocal?: { x: number; y: number; z: number };
}

/** Limites ratificados em `LUMINARIA §2`. */
export const LUZ_LIMITES = {
  fluxoLmMax: 1_000_000,
  kelvinMin: 1000,
  kelvinMax: 12000,
  conesGrausMax: 180,
} as const;

/** Chaves reservadas de `Component.values` que sobrescrevem a fonte de luz da família. */
export const CHAVES_LUZ = {
  fluxoLm: 'luz.fluxoLm',
  kelvin: 'luz.kelvin',
  coneInterno: 'luz.coneInterno',
  coneExterno: 'luz.coneExterno',
  largura: 'luz.largura',
  altura: 'luz.altura',
  raio: 'luz.raio',
  /** Liga/desliga a sombra da instância (painel Fotometria, L4); só booleano vale. */
  sombra: 'luz.sombra',
  /** Perfil fotométrico embutido (`downlight_aberto` | `spot_fechado` | `wall_washer` | `difuso`). */
  perfil: 'luz.perfil',
  /** Nome de exibição do arquivo `.ies` importado. */
  iesNome: 'luz.iesNome',
  /** Texto `.ies` importado (LM-63). */
  iesTexto: 'luz.iesTexto',
  /** Liga/desliga o brilho visível da lâmpada/difusor (`true` = entra no bloom e reflexo). */
  lampadaVisivel: 'luz.lampadaVisivel',
  /** Cor `#rrggbb` do difusor visível. */
  corDifusor: 'luz.corDifusor',
} as const;

export type ValoresDaInstancia = Record<string, number | string | boolean>;

const TIPOS: readonly string[] = ['pontual', 'spot', 'hemisferica', 'area'];
const FORMAS: readonly string[] = ['retangulo', 'linha', 'disco', 'esfera'];

const finito = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const positivo = (n: unknown): n is number => finito(n) && n > 0;

/** Erros da fonte de luz, em pt-BR; lista vazia = válida. `undefined` (família sem luz) é válido. */
export function validarFonteDeLuz(luz: FonteDeLuz | undefined): string[] {
  if (luz === undefined || luz === null) return [];
  if (!ehObjeto(luz)) return ['The light source must be an object.'];
  const l = luz as unknown as Record<string, unknown>;
  const erros: string[] = [];

  const tipo = l.tipo;
  if (typeof tipo !== 'string' || !TIPOS.includes(tipo)) {
    erros.push(`Invalid light source type (${String(tipo)}): use pontual, spot, hemisferica or area.`);
  }

  const forma = l.forma;
  if (forma !== undefined) {
    if (tipo === 'area') {
      if (typeof forma !== 'string' || !FORMAS.includes(forma)) {
        erros.push(`Invalid area light shape (${String(forma)}): use retangulo, linha, disco or esfera.`);
      }
    } else if (tipo === 'pontual') {
      if (forma !== 'esfera') erros.push('A point light only accepts the sphere shape (with a radius); the other shapes are for area lights.');
    } else {
      erros.push('The light shape only applies to the area type (sphere also for point lights).');
    }
  }

  const cor = l.cor;
  if (!ehObjeto(cor)) {
    erros.push('The light colour must give the kelvin or rgb mode.');
  } else if (cor.modo === 'kelvin') {
    if (!finito(cor.kelvin) || cor.kelvin < LUZ_LIMITES.kelvinMin || cor.kelvin > LUZ_LIMITES.kelvinMax) {
      erros.push(`Invalid colour temperature: use kelvin between ${LUZ_LIMITES.kelvinMin} e ${LUZ_LIMITES.kelvinMax}.`);
    }
  } else if (cor.modo === 'rgb') {
    if (typeof cor.rgb !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(cor.rgb)) {
      erros.push(`Invalid rgb colour (${String(cor.rgb)}): use the #rrggbb format.`);
    }
  } else {
    erros.push('Invalid colour mode: use kelvin or rgb.');
  }

  if (!finito(l.fluxoLm) || l.fluxoLm <= 0 || l.fluxoLm > LUZ_LIMITES.fluxoLmMax) {
    erros.push(`Invalid luminous flux: use a value greater than 0 lm and at most ${LUZ_LIMITES.fluxoLmMax} lm.`);
  }

  const cones = l.conesGraus;
  if (cones !== undefined) {
    if (tipo !== 'spot') {
      erros.push('Cone angles only apply to spot lights.');
    } else if (
      !ehObjeto(cones) ||
      !finito(cones.interno) ||
      !finito(cones.externo) ||
      !(cones.interno > 0) ||
      !(cones.interno < cones.externo) ||
      !(cones.externo <= LUZ_LIMITES.conesGrausMax)
    ) {
      erros.push(
        `Invalid cone angles: the inner one must be greater than 0° and less than the outer one, and the outer one at most ${LUZ_LIMITES.conesGrausMax}°.`,
      );
    }
  }

  const tamanho = l.tamanhoMm;
  if (tipo === 'area') {
    if (!ehObjeto(tamanho)) {
      erros.push('An area light needs its size in mm (width and, depending on the shape, height or radius).');
    } else {
      if (!positivo(tamanho.largura)) erros.push('The area light width must be greater than 0 mm.');
      const formaArea = forma === undefined ? 'retangulo' : forma;
      if ((formaArea === 'retangulo' || formaArea === 'disco') && !positivo(tamanho.altura)) {
        erros.push('The area light height must be greater than 0 mm for rectangle or disc.');
      }
      if (formaArea === 'esfera' && !positivo(tamanho.raio)) {
        erros.push('The area light radius must be greater than 0 mm for sphere.');
      }
    }
  } else if (tipo === 'pontual' && forma === 'esfera') {
    if (!ehObjeto(tamanho) || !positivo(tamanho.raio)) {
      erros.push('A point light with the sphere shape needs a radius in mm greater than 0.');
    }
  }

  if (l.alcanceM !== undefined && !positivo(l.alcanceM)) {
    erros.push('The light range must be greater than 0 m when given.');
  }

  const ies = l.ies;
  if (ies !== undefined) {
    if (!ehObjeto(ies) || typeof ies.hash !== 'string' || ies.hash.trim() === '') {
      erros.push('The IES file needs a non-empty hash.');
    }
  }
  if (l.perfil !== undefined && (typeof l.perfil !== 'string' || !(PERFIS_DE_LUZ as readonly string[]).includes(l.perfil))) {
    erros.push(`Invalid light profile (${String(l.perfil)}).`);
  }
  if (l.iesTexto !== undefined) {
    if (typeof l.iesTexto !== 'string') {
      erros.push('The IES content must be text.');
    } else {
      try {
        parsearIes(l.iesTexto);
      } catch (e) {
        erros.push(`Invalid IES content: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
  if (l.lampadaVisivel !== undefined && typeof l.lampadaVisivel !== 'boolean') {
    erros.push('lampadaVisivel must be boolean.');
  }
  if (l.corDifusor !== undefined && (typeof l.corDifusor !== 'string' || !HEX_COLOR.test(l.corDifusor))) {
    erros.push(`Invalid diffuser colour (${String(l.corDifusor)}): use the #rrggbb format.`);
  }

  return erros;
}

/** Cópia profunda dos níveis que a resolução pode alterar. */
function copiarFonteDeLuz(luz: FonteDeLuz): FonteDeLuz {
  const copia: FonteDeLuz = { ...luz, cor: { ...luz.cor } };
  if (luz.conesGraus) copia.conesGraus = { ...luz.conesGraus };
  if (luz.tamanhoMm) copia.tamanhoMm = { ...luz.tamanhoMm };
  if (luz.ies) copia.ies = { ...luz.ies };
  if (luz.posicaoLocalMm) copia.posicaoLocalMm = { ...luz.posicaoLocalMm };
  if (luz.direcaoLocal) copia.direcaoLocal = { ...luz.direcaoLocal };
  return copia;
}

/** Valor numérico da instância para a chave, se existir e for finito. */
function numeroDosValores(valores: ValoresDaInstancia | undefined, chave: string): number | undefined {
  const v = valores?.[chave];
  return finito(v) ? v : undefined;
}

/**
 * Fonte de luz da instância: o bloco da família com os `luz.*` de `Component.values` aplicados. Override fora da faixa
 * é ignorado (vale o da família). Não altera `familia` nem `valoresDaInstancia`.
 */
export function resolverFonteDeLuz(familia: { luz?: FonteDeLuz }, valoresDaInstancia?: ValoresDaInstancia): FonteDeLuz {
  const base = familia.luz;
  if (!base) throw new Error('The family has no light source (light block missing).');
  const luz = copiarFonteDeLuz(base);

  const fluxo = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.fluxoLm);
  if (fluxo !== undefined && fluxo > 0 && fluxo <= LUZ_LIMITES.fluxoLmMax) luz.fluxoLm = fluxo;

  if (luz.cor.modo === 'kelvin') {
    const kelvin = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.kelvin);
    if (kelvin !== undefined && kelvin >= LUZ_LIMITES.kelvinMin && kelvin <= LUZ_LIMITES.kelvinMax) luz.cor.kelvin = kelvin;
  }

  if (luz.conesGraus) {
    const candInterno = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.coneInterno);
    const candExterno = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.coneExterno);
    const interno = candInterno !== undefined && candInterno > 0 && candInterno < LUZ_LIMITES.conesGrausMax ? candInterno : luz.conesGraus.interno;
    const externo = candExterno !== undefined && candExterno > 0 && candExterno <= LUZ_LIMITES.conesGrausMax ? candExterno : luz.conesGraus.externo;
    // O par só muda se continuar válido; senão os dois voltam ao da família.
    if (interno > 0 && interno < externo && externo <= LUZ_LIMITES.conesGrausMax) luz.conesGraus = { interno, externo };
  }

  if (luz.tamanhoMm) {
    const largura = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.largura);
    const altura = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.altura);
    const raio = numeroDosValores(valoresDaInstancia, CHAVES_LUZ.raio);
    if (largura !== undefined && largura > 0) luz.tamanhoMm.largura = largura;
    if (altura !== undefined && altura > 0) luz.tamanhoMm.altura = altura;
    if (raio !== undefined && raio > 0) luz.tamanhoMm.raio = raio;
  }

  const sombra = valoresDaInstancia?.[CHAVES_LUZ.sombra];
  if (typeof sombra === 'boolean') luz.projetaSombra = sombra;

  const perfil = valoresDaInstancia?.[CHAVES_LUZ.perfil];
  if (typeof perfil === 'string' && (PERFIS_DE_LUZ as readonly string[]).includes(perfil)) {
    luz.perfil = perfil as PerfilDeLuz;
  }

  const iesTexto = valoresDaInstancia?.[CHAVES_LUZ.iesTexto];
  if (typeof iesTexto === 'string' && iesTexto.trim() !== '') {
    try {
      parsearIes(iesTexto);
      luz.iesTexto = iesTexto;
      const iesNome = valoresDaInstancia?.[CHAVES_LUZ.iesNome];
      if (typeof iesNome === 'string' && iesNome.trim() !== '') {
        luz.ies = { caminho: iesNome.trim(), hash: luz.ies?.hash ?? 'inline' };
      }
    } catch {
      // IES inválido na instância é ignorado; vale o da família.
    }
  }

  const lampadaVisivel = valoresDaInstancia?.[CHAVES_LUZ.lampadaVisivel];
  if (typeof lampadaVisivel === 'boolean') luz.lampadaVisivel = lampadaVisivel;

  const corDifusor = valoresDaInstancia?.[CHAVES_LUZ.corDifusor];
  if (typeof corDifusor === 'string' && HEX_COLOR.test(corDifusor)) luz.corDifusor = corDifusor;

  return luz;
}
