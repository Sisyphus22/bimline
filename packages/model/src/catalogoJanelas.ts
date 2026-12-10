import { ot } from './catalogoAberturasBase.ts';
import { openingName, type Lang } from './i18n.ts';
import type { OpeningLeaves, OpeningType, PlanSymbol } from './openingTypes.ts';

/**
 * Catálogo brasileiro de janelas. As medidas são do VÃO (sem `nominalRef`), em largura × altura, como nas tabelas dos
 * fabricantes. Peitoris usuais: correr 1,00–1,10; maxim-ar e basculante 1,50; guilhotina 0,90. Códigos a partir de J-12
 * (J-01 a J-11 e V-02 estão em defaults.ts). Janelas já existentes com a mesma família, folhas e medida não foram
 * repetidas (ex.: correr 120 × 120, correr 150 × 100, maxim-ar 60 × 60, de abrir 120 × 120).
 */

type Extra = Partial<Omit<OpeningType, 'id' | 'kind' | 'name' | 'code' | 'width' | 'height' | 'sill' | 'leaves' | 'plan' | 'frameMaterialId' | 'glassMaterialId' | 'closure'>>;

/** Janela pelo vão; o material do batente é alumínio, salvo pedido em contrário. */
const janela = (
  id: string,
  code: string,
  name: string,
  width: number,
  height: number,
  sill: number,
  leaves: OpeningLeaves,
  plan: PlanSymbol,
  extra: Extra = {},
  frame = 'mat_aluminio',
): OpeningType => ot({ id, kind: 'window', name, code, width, height, sill, leaves, plan, ...extra }, frame);

const CATALOGO_JANELAS_BR_PT: OpeningType[] = [
  // Correr: 2, 3 e 4 folhas (símbolo sliding).
  janela('ot_jc2_120x100', 'J-12', 'Sliding window 2 leaves 120 x 100', 1.2, 1.0, 1.1, 2, 'sliding'),
  janela('ot_jc2_150x120', 'J-13', 'Sliding window 2 leaves 150 x 120', 1.5, 1.2, 1.1, 2, 'sliding'),
  janela('ot_jc2_120x150', 'J-14', 'Sliding window 2 leaves 120 x 150', 1.2, 1.5, 1.0, 2, 'sliding'),
  janela('ot_jc3_150x100', 'J-15', 'Sliding window 3 leaves 150 x 100', 1.5, 1.0, 1.1, 3, 'sliding'),
  janela('ot_jc3_200x120', 'J-16', 'Sliding window 3 leaves 200 x 120', 2.0, 1.2, 1.1, 3, 'sliding'),
  janela('ot_jc4_200x100', 'J-17', 'Sliding window 4 leaves 200 x 100', 2.0, 1.0, 1.1, 4, 'sliding'),
  janela('ot_jc4_200x120', 'J-18', 'Sliding window 4 leaves 200 x 120', 2.0, 1.2, 1.1, 4, 'sliding'),
  janela('ot_jc4_240x120', 'J-19', 'Sliding window 4 leaves 240 x 120', 2.4, 1.2, 1.1, 4, 'sliding'),
  // Maxim-ar (eixo horizontal no topo, abre para fora): peitoril 1,50.
  janela('ot_jm_40x40', 'J-20', 'Awning window 40 x 40', 0.4, 0.4, 1.5, 1, 'casement'),
  janela('ot_jm_50x50', 'J-21', 'Awning window 50 x 50', 0.5, 0.5, 1.5, 1, 'casement'),
  janela('ot_jm_80x60', 'J-22', 'Awning window 80 x 60', 0.8, 0.6, 1.5, 1, 'casement'),
  janela('ot_jm_80x80', 'J-23', 'Awning window 80 x 80', 0.8, 0.8, 1.5, 1, 'casement'),
  janela('ot_jm_100x100', 'J-24', 'Awning window 100 x 100', 1.0, 1.0, 1.5, 1, 'casement'),
  // Basculante (eixo horizontal atravessa a folha): peitoril 1,50.
  janela('ot_jb_40x40', 'J-25', 'Hopper window 40 x 40', 0.4, 0.4, 1.5, 1, 'tilt'),
  janela('ot_jb_60x40', 'J-26', 'Hopper window 60 x 40', 0.6, 0.4, 1.5, 1, 'tilt'),
  janela('ot_jb_80x40', 'J-27', 'Hopper window 80 x 40', 0.8, 0.4, 1.5, 1, 'tilt'),
  janela('ot_jb_100x40', 'J-28', 'Hopper window 100 x 40', 1.0, 0.4, 1.5, 1, 'tilt'),
  janela('ot_jb_60x60', 'J-29', 'Hopper window 60 x 60', 0.6, 0.6, 1.5, 1, 'tilt'),
  janela('ot_jb_80x60', 'J-30', 'Hopper window 80 x 60', 0.8, 0.6, 1.5, 1, 'tilt'),
  janela('ot_jb_100x60', 'J-31', 'Hopper window 100 x 60', 1.0, 0.6, 1.5, 1, 'tilt'),
  janela('ot_jb_100x100', 'J-32', 'Hopper window 100 x 100', 1.0, 1.0, 1.5, 1, 'tilt'),
  // Pivotante (eixo vertical deslocado da borda).
  janela('ot_jpv_60x60', 'J-33', 'Pivot window 60 x 60', 0.6, 0.6, 1.0, 1, 'pivotwin'),
  janela('ot_jpv_80x80', 'J-34', 'Pivot window 80 x 80', 0.8, 0.8, 1.0, 1, 'pivotwin'),
  janela('ot_jpv_100x100', 'J-35', 'Pivot window 100 x 100', 1.0, 1.0, 1.0, 1, 'pivotwin'),
  janela('ot_jpv_120x120', 'J-36', 'Pivot window 120 x 120', 1.2, 1.2, 1.0, 1, 'pivotwin'),
  // Guilhotina (duas folhas deslizando na vertical): peitoril 0,90.
  janela('ot_jg_60x120', 'J-37', 'Sash window 60 x 120', 0.6, 1.2, 0.9, 2, 'hung'),
  janela('ot_jg_80x120', 'J-38', 'Sash window 80 x 120', 0.8, 1.2, 0.9, 2, 'hung'),
  janela('ot_jg_100x150', 'J-39', 'Sash window 100 x 150', 1.0, 1.5, 0.9, 2, 'hung'),
  // De abrir (giro lateral): uma folha e duas folhas.
  janela('ot_jab_60x60', 'J-40', 'Casement window 1 leaf 60 x 60', 0.6, 0.6, 1.1, 1, 'hinged'),
  janela('ot_jab_80x80', 'J-41', 'Casement window 1 leaf 80 x 80', 0.8, 0.8, 1.1, 1, 'hinged'),
  janela('ot_jab_100x100', 'J-42', 'Casement window 1 leaf 100 x 100', 1.0, 1.0, 1.1, 1, 'hinged'),
  janela('ot_jab2_150x120', 'J-43', 'Casement window 2 leaves 150 x 120', 1.5, 1.2, 1.1, 2, 'hinged'),
  // Fixas.
  janela('ot_jf_80x60', 'J-44', 'Fixed window 80 x 60', 0.8, 0.6, 1.5, 1, 'fixed'),
  janela('ot_jf_120x120', 'J-45', 'Fixed window 120 x 120', 1.2, 1.2, 1.1, 1, 'fixed'),
  // Veneziana: uma folha (a família aceita só uma; 2 e 4 folhas não existem na família).
  janela('ot_jven_120x100', 'J-46', 'Louvred window 120 x 100', 1.2, 1.0, 1.5, 1, 'louver'),
  janela('ot_jven_150x100', 'J-47', 'Louvred window 150 x 100', 1.5, 1.0, 1.5, 1, 'louver'),
  // Bandeira: fixa acima da porta (peitoril 2,10).
  janela('ot_jban_90x40', 'J-48', 'Fixed transom 90 x 40', 0.9, 0.4, 2.1, 1, 'fixed'),
  janela('ot_jban_90x60', 'J-49', 'Fixed transom 90 x 60', 0.9, 0.6, 2.1, 1, 'fixed'),
  // Banheiro: maxim-ar com peitoril alto.
  janela('ot_jbanh_100x50', 'J-50', 'Bathroom window (high sill) 100 x 50', 1.0, 0.5, 1.8, 1, 'casement'),
  // Guilhotina em madeira e alumínio (J-65 a J-68).
  janela('ot_jg_100x140_madeira', 'J-65', 'Sash window 100 x 140 timber', 1.0, 1.4, 0.9, 2, 'hung', {}, 'mat_madeira'),
  janela('ot_jg_100x140_aluminio', 'J-66', 'Sash window 100 x 140 aluminium', 1.0, 1.4, 0.9, 2, 'hung'),
  janela('ot_jg_120x150_madeira', 'J-67', 'Sash window 120 x 150 timber', 1.2, 1.5, 0.9, 2, 'hung', {}, 'mat_madeira'),
  janela('ot_jg_120x150_aluminio', 'J-68', 'Sash window 120 x 150 aluminium', 1.2, 1.5, 0.9, 2, 'hung'),
  // Basculante com peitoril alto de banheiro/cozinha (J-69 e J-70).
  janela('ot_jb_60x60_p160', 'J-69', 'Hopper window 60 x 60 with high sill', 0.6, 0.6, 1.6, 1, 'tilt'),
  janela('ot_jb_80x80_p160', 'J-70', 'Hopper window 80 x 80 with high sill', 0.8, 0.8, 1.6, 1, 'tilt'),
  // Piso-teto fixa, do piso ao teto (J-71 e J-72).
  janela('ot_jpiso_200x260', 'J-71', 'Floor-to-ceiling fixed window 200 x 260', 2.0, 2.6, 0, 1, 'fixed'),
  janela('ot_jpiso_300x260', 'J-72', 'Floor-to-ceiling fixed window 300 x 260', 3.0, 2.6, 0, 1, 'fixed'),
  // Veneziana em vão quadrado (J-73).
  janela('ot_jven_120x120', 'J-73', 'Louvred window 120 x 120', 1.2, 1.2, 1.5, 1, 'louver'),
  // Colonial: vidro dividido pela grade do caixilho (`grid`), que vale em vão retangular (J-74 e J-75).
  janela('ot_jcol_correr2_150x120', 'J-74', 'Colonial sliding window 2 leaves 150 x 120', 1.5, 1.2, 1.1, 2, 'sliding', {
    grid: { cols: 3, rows: 2 },
  }),
  janela('ot_jcol_abrir2_120x120', 'J-75', 'Colonial casement window 2 leaves 120 x 120', 1.2, 1.2, 1.1, 2, 'hinged', {
    grid: { cols: 2, rows: 3 },
  }),
];

/** Catálogo de janelas no idioma pedido (nomes são gerados na criação). */
export function catalogoJanelas(lang: Lang = 'en'): OpeningType[] {
  return CATALOGO_JANELAS_BR_PT.map((x) => ({ ...x, name: openingName(x.name, lang) }));
}

/** Catálogo de janelas em PT (compatibilidade); use `catalogoJanelas(lang)` para o idioma ativo. */
export const CATALOGO_JANELAS_BR: OpeningType[] = catalogoJanelas('en');
