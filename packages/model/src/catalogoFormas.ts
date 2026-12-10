import { ot } from './catalogoAberturasBase.ts';
import { openingName, type Lang } from './i18n.ts';
import type { OpeningShape } from './openingShape.ts';
import type { OpeningLeaves, OpeningType, PlanSymbol } from './openingTypes.ts';

/**
 * Tipos de catálogo com forma de vão (docs/estudo-esquadrias/34, §5): arco pleno, abatido, ogival, círculo (óculo) e empena,
 * em porta e em janela. Só entram as formas que as fontes do estudo sustentam (docs/estudo-esquadrias/20 §3.1 e §6, coleta 13
 * §3 e os presets de estilo do Lapin: Romanesque = `round`, Victorian = `segmental` com flecha w/6, Arched casement = `segmental`
 * com flecha w/4, Gothic = `pointed` equilátero, Round window = `circle` com altura = largura; empena com flecha w/4).
 *
 * AS DIMENSÕES SÃO ILUSTRATIVAS. Nenhuma fonte coletada (13, 15) dá medida de porta ou janela em arco, ogival, óculo ou empena
 * (doc 20 §6: "Dimensões padrão de arco ou círculo: nenhuma fonte"). Os valores seguem as medidas padrão do Lapin (porta
 * 0,90 x 2,10; janela 1,20 x 1,50 com peitoril 0,90, doc 20 §1.1 e §2.1), que são predefinição de software, não norma. Todo tipo
 * daqui leva "Dimensão ilustrativa" no campo de nota (`description`), que aparece no painel "Quadro e dados".
 *
 * Ferradura NÃO entra no catálogo: as fontes (20, 13, 15) não a tratam como tipo de esquadria; existe no modelo e no diálogo
 * (doc 32), e o usuário a cria a partir de qualquer tipo. O trapézio entra só na ficha de catálogo J1 (oitão), sem fonte de
 * medida. Códigos: P-86 a P-88, P-98, P-99, J-60 a J-64 e J-80 a J-86.
 *
 * Medida do VÃO (sem `nominalRef`), como as janelas e os portões: a forma é dimensionada pela largura e pela altura do tipo
 * (`openingShapeOf` lê `width` e `height` do tipo, não a folha). Por isso as portas daqui não usam a referência na folha.
 */

const NOTA = 'Illustrative size';

/** Raiz de 3 sobre 2: flecha do ogival equilátero (Lapin, Gothic), `w · √3 / 2`, arredondada a 1 cm. */
const equilatero = (w: number): number => Math.round(w * 0.866 * 100) / 100;

function porta(id: string, code: string, name: string, width: number, height: number, shape: OpeningShape, fonte: string): OpeningType {
  return ot({ id, kind: 'door', name, code, width, height, sill: 0, leaves: 1, plan: 'swing', description: `${NOTA}. ${fonte}`, shape });
}

function janela(id: string, code: string, name: string, width: number, height: number, sill: number, leaves: OpeningLeaves, plan: PlanSymbol, shape: OpeningShape, fonte: string): OpeningType {
  return ot({ id, kind: 'window', name, code, width, height, sill, leaves, plan, description: `${NOTA}. ${fonte}`, shape }, 'mat_aluminio');
}

const CATALOGO_FORMAS_PT: OpeningType[] = [
  porta('ot_parcop_90x210', 'P-86', 'Round arch door 90 x 210', 0.9, 2.1, { kind: 'round', width: 0.9, height: 2.1 }, 'Shape: round arch (Lapin, Romanesque).'),
  porta('ot_parcoab_90x210', 'P-87', 'Segmental arch door 90 x 210', 0.9, 2.1, { kind: 'segmental', width: 0.9, height: 2.1, rise: 0.15 }, 'Shape: segmental arch, rise w/6 (Lapin, Victorian).'),
  porta('ot_pogival_90x210', 'P-88', 'Pointed arch door 90 x 210', 0.9, 2.1, { kind: 'pointed', width: 0.9, height: 2.1, rise: equilatero(0.9) }, 'Shape: equilateral pointed arch, rise w·√3/2 (Lapin, Gothic).'),
  // Portas altas em arco (P-98 e P-99), madeira: 2,40 m de vão, sem `nominalRef`.
  porta('ot_parcop_90x240', 'P-98', 'Round arch door 90 x 240', 0.9, 2.4, { kind: 'round', width: 0.9, height: 2.4 }, 'Shape: round arch (Lapin, Romanesque).'),
  porta('ot_parcoab_120x240', 'P-99', 'Segmental arch door 120 x 240', 1.2, 2.4, { kind: 'segmental', width: 1.2, height: 2.4, rise: 0.2 }, 'Shape: segmental arch, rise w/6 (Lapin, Victorian).'),
  janela('ot_jarcop_120x150', 'J-60', 'Round arch window 120 x 150', 1.2, 1.5, 0.9, 1, 'fixed', { kind: 'round', width: 1.2, height: 1.5 }, 'Shape: round arch (Lapin, Romanesque).'),
  janela('ot_jarcoab_120x150', 'J-61', 'Segmental arch window 120 x 150 (2 leaves)', 1.2, 1.5, 0.9, 2, 'hinged', { kind: 'segmental', width: 1.2, height: 1.5, rise: 0.3 }, 'Shape: segmental arch, rise w/4 (Lapin, Arched casement).'),
  janela('ot_jogival_80x150', 'J-62', 'Pointed arch window 80 x 150', 0.8, 1.5, 0.9, 1, 'fixed', { kind: 'pointed', width: 0.8, height: 1.5, rise: equilatero(0.8) }, 'Shape: equilateral pointed arch, rise w·√3/2 (Lapin, Gothic).'),
  janela('ot_joculo_80x80', 'J-63', 'Round window (oculus) 80 x 80', 0.8, 0.8, 1.1, 1, 'fixed', { kind: 'circle', width: 0.8, height: 0.8 }, 'Shape: circle, height equal to width (Lapin, Round window).'),
  janela('ot_jempena_100x100', 'J-64', 'Gable window 100 x 100', 1.0, 1.0, 1.0, 1, 'fixed', { kind: 'gable', width: 1.0, height: 1.0, rise: 0.25 }, 'Shape: gable, rise w/4 (Lapin, gable).'),
  // Óculos de 60 e 90 cm e meia-lua de 120 x 60 (J-80 a J-82).
  janela('ot_joculo_60x60', 'J-80', 'Round window (oculus) 60 x 60', 0.6, 0.6, 1.1, 1, 'fixed', { kind: 'circle', width: 0.6, height: 0.6 }, 'Shape: circle, height equal to width (Lapin, Round window).'),
  janela('ot_joculo_90x90', 'J-81', 'Round window (oculus) 90 x 90', 0.9, 0.9, 1.1, 1, 'fixed', { kind: 'circle', width: 0.9, height: 0.9 }, 'Shape: circle, height equal to width (Lapin, Round window).'),
  janela('ot_jmeialua_120x60', 'J-82', 'Half-moon window 120 x 60', 1.2, 0.6, 1.5, 1, 'fixed', { kind: 'round', width: 1.2, height: 0.6 }, 'Shape: half-moon, round arch with height equal to half the width (Lapin, Romanesque).'),
  // Arco pleno, ogival, trapézio de oitão e empena (J-83 a J-86).
  janela('ot_jarcop_100x180', 'J-83', 'Round arch window 100 x 180', 1.0, 1.8, 0.9, 1, 'fixed', { kind: 'round', width: 1.0, height: 1.8 }, 'Shape: round arch (Lapin, Romanesque).'),
  janela('ot_jogival_80x200', 'J-84', 'Pointed arch window 80 x 200', 0.8, 2.0, 0.7, 1, 'fixed', { kind: 'pointed', width: 0.8, height: 2.0, rise: equilatero(0.8) }, 'Shape: equilateral pointed arch, rise w·√3/2 (Lapin, Gothic).'),
  janela('ot_jtrapezio_200x100', 'J-85', 'Trapezoid window 200 x 100', 2.0, 1.0, 1.5, 1, 'fixed', { kind: 'trapezoid', width: 2.0, height: 1.0, topWidth: 0.6 }, 'Shape: symmetrical trapezoid, 60 cm top.'),
  janela('ot_jempena_150x120', 'J-86', 'Gable window 150 x 120', 1.5, 1.2, 1.5, 1, 'fixed', { kind: 'gable', width: 1.5, height: 1.2, rise: 0.375 }, 'Shape: gable, rise w/4 (Lapin, gable).'),
];

/** Catálogo de tipos com forma de vão no idioma pedido (nomes são gerados na criação). */
export function catalogoFormas(lang: Lang = 'en'): OpeningType[] {
  return CATALOGO_FORMAS_PT.map((x) => ({ ...x, name: openingName(x.name, lang), ...(x.shape ? { shape: { ...x.shape } } : {}) }));
}
