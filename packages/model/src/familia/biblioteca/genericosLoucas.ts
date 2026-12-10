import type { Familia } from '../tipos.ts';
import { bloco, booleano, chapaZ, comprimento, derivado, enumerado, material, nova, placaX, placaY } from './novosApoio.ts';

/*
 * Genéricos (bloco em caixa, painel plano, perfil linear) e louças e metais que cabem em chapas (cubas de inox e de embutir,
 * bancada com recorte para cuba, box de vidro reto e de canto, prateleira e porta-toalha, espelho com moldura). O editor não faz
 * bacia, lavatório de coluna, banheira nem torneira (virão por importação de blocos). Medidas em mm.
 */

const IN = 'mat_metal';
const VI = 'mat_vidro_incolor';

// ───────────────────────── genéricos ─────────────────────────

export const FAMILIA_BLOCO_CAIXA: Familia = nova({
  id: 'fam_bloco_caixa',
  nome: 'Box block',
  categoria: 'generico',
  descricao: 'Generic parametric box: solid block or hollow box open at the top, with adjustable wall thickness and any material.',
  parametros: [
    comprimento('L', 'Width', 600, 20, 4000),
    comprimento('A', 'Height', 600, 20, 3000),
    comprimento('P', 'Depth', 600, 20, 4000),
    booleano('oco', 'Hollow box (open at the top)', false),
    comprimento('e', 'Wall thickness', 18, 3, 50, 1),
    material('material', 'Material', 'madeira_macica'),
  ],
  pecas: [
    bloco('bloco', 'Solid block', '0', '0', '0', 'L', 'P', 'A', 'material', { quando: '!oco' }),
    chapaZ('fundoCaixa', 'Box bottom', 'base', '0', '0', '0', 'L', 'P', 'min(e, A - 1)', 'material', { quando: 'oco' }),
    placaX('ladoE', 'Left side', 'lateral', '0', '0', 'min(e, A - 1)', 'P', 'A - min(e, A - 1)', 'min(e, L / 3)', 'material', { quando: 'oco' }),
    placaX('ladoD', 'Right side', 'lateral', 'L - min(e, L / 3)', '0', 'min(e, A - 1)', 'P', 'A - min(e, A - 1)', 'min(e, L / 3)', 'material', { quando: 'oco' }),
    placaY('frenteCaixa', 'Front', 'painel', 'min(e, L / 3)', '0', 'min(e, A - 1)', 'L - 2 * min(e, L / 3)', 'A - min(e, A - 1)', 'min(e, P / 3)', 'material', { quando: 'oco' }),
    placaY('fundoParede', 'Back', 'painel', 'min(e, L / 3)', 'P - min(e, P / 3)', 'min(e, A - 1)', 'L - 2 * min(e, L / 3)', 'A - min(e, A - 1)', 'min(e, P / 3)', 'material', { quando: 'oco' }),
  ],
  tipos: [
    { id: 'cubo60', nome: 'Cubo 600', valores: { L: 600, A: 600, P: 600 } },
    { id: 'caixa_oca', nome: 'Hollow box 800 × 400 × 400', valores: { L: 800, A: 400, P: 400, oco: true } },
    { id: 'laje', nome: 'Low slab 2000 × 100 × 1000', valores: { L: 2000, A: 100, P: 1000 } },
  ],
  tipoPadrao: 'cubo60',
});

export const FAMILIA_PAINEL_PLANO: Familia = nova({
  id: 'fam_painel_plano',
  nome: 'Flat panel',
  categoria: 'generico',
  descricao: 'Standing flat panel of adjustable thickness, for hoardings, backs, partitions and boards, in any material.',
  parametros: [
    comprimento('L', 'Width', 1200, 50, 6000),
    comprimento('A', 'Height', 2400, 50, 6000),
    comprimento('P', 'Thickness', 18, 3, 200, 1),
    material('material', 'Material', 'mat_porta'),
  ],
  pecas: [placaY('painel', 'Panel', 'painel', '0', '0', '0', 'L', 'A', 'P', 'material')],
  tipos: [
    { id: 'painel12x24', nome: 'Panel 1200 × 2400 × 18', valores: { L: 1200, A: 2400, P: 18 } },
    { id: 'divisoria', nome: 'Partition 900 × 2100 × 35', valores: { L: 900, A: 2100, P: 35 } },
    { id: 'placa', nome: 'Plate 600 × 400 × 6', valores: { L: 600, A: 400, P: 6 } },
  ],
  tipoPadrao: 'painel12x24',
});

export const FAMILIA_PERFIL_LINEAR: Familia = nova({
  id: 'fam_perfil_linear',
  nome: 'Linear profile',
  categoria: 'generico',
  descricao: 'Linear profile along the X axis: solid bar, rectangular tube (4 sheets) or angle (two flanges), with adjustable H × D section and wall thickness.',
  parametros: [
    comprimento('L', 'Length', 1000, 50, 6000),
    comprimento('A', 'Section height', 40, 20, 300, 5),
    comprimento('P', 'Section width', 40, 20, 300, 5),
    enumerado('forma', 'Section shape', 'barra', [['barra', 'Solid bar'], ['tubo', 'Rectangular tube'], ['cantoneira', 'Angle']]),
    comprimento('e', 'Wall thickness', 3, 1, 8, 1),
    material('material', 'Material', 'mat_metal'),
  ],
  pecas: [
    bloco('barra', 'Bar', '0', '0', '0', 'L', 'P', 'A', 'material', { quando: 'forma == "barra"' }),
    chapaZ('tuboInf', 'Tube: bottom face', 'base', '0', '0', '0', 'L', 'P', 'e', 'material', { quando: 'forma == "tubo"' }),
    chapaZ('tuboSup', 'Tube: top face', 'topo', '0', '0', 'A - e', 'L', 'P', 'e', 'material', { quando: 'forma == "tubo"' }),
    placaY('tuboFrente', 'Tube: front face', 'painel', '0', '0', 'e', 'L', 'A - 2 * e', 'e', 'material', { quando: 'forma == "tubo"' }),
    placaY('tuboFundo', 'Tube: back face', 'painel', '0', 'P - e', 'e', 'L', 'A - 2 * e', 'e', 'material', { quando: 'forma == "tubo"' }),
    chapaZ('abaBase', 'Angle: horizontal flange', 'base', '0', '0', '0', 'L', 'P', 'e', 'material', { quando: 'forma == "cantoneira"' }),
    placaY('abaVertical', 'Angle: vertical flange', 'painel', '0', '0', 'e', 'L', 'A - e', 'e', 'material', { quando: 'forma == "cantoneira"' }),
  ],
  tipos: [
    { id: 'barra40', nome: 'Bar 40 × 40 × 1000', valores: { L: 1000, A: 40, P: 40 } },
    { id: 'tubo50x30', nome: 'Tube 50 × 30 × 3000', valores: { L: 3000, A: 50, P: 30, forma: 'tubo' } },
    { id: 'cantoneira', nome: 'Angle 40 × 40 × 1000', valores: { L: 1000, A: 40, P: 40, forma: 'cantoneira' } },
  ],
  tipoPadrao: 'barra40',
});

export const GENERICOS_NOVOS: Familia[] = [FAMILIA_BLOCO_CAIXA, FAMILIA_PAINEL_PLANO, FAMILIA_PERFIL_LINEAR];

// ───────────────────────── louças e metais ─────────────────────────

export const FAMILIA_CUBA_INOX: Familia = nova({
  id: 'fam_cuba_inox',
  nome: 'Square stainless sink',
  categoria: 'loucas',
  descricao: 'Square drop-in stainless sink made of flat sheets (bottom, four walls and waste). No curves; the valve and tap will come from an imported block.',
  parametros: [
    comprimento('L', 'Width', 400, 300, 600),
    comprimento('A', 'Basin depth', 200, 150, 300),
    comprimento('P', 'Length', 400, 300, 600),
    comprimento('e', 'Sheet thickness', 2, 1, 5, 1),
  ],
  pecas: [
    chapaZ('fundo', 'Back', 'base', 'e', 'e', '0', 'L - 2 * e', 'P - 2 * e', 'e', IN),
    placaY('frente', 'Front wall', 'painel', '0', '0', '0', 'L', 'A', 'e', IN),
    placaY('traseira', 'Back wall', 'painel', '0', 'P - e', '0', 'L', 'A', 'e', IN),
    placaX('esquerda', 'Left wall', 'lateral', '0', 'e', '0', 'P - 2 * e', 'A', 'e', IN),
    placaX('direita', 'Right wall', 'lateral', 'L - e', 'e', '0', 'P - 2 * e', 'A', 'e', IN),
    bloco('ralo', 'Waste', 'L / 2 - 30', 'P / 2 - 30', 'e', '60', '60', '3', IN),
  ],
  tipos: [
    { id: 'cuba40', nome: 'Sink 400 × 400 × 200', valores: { L: 400, P: 400, A: 200 } },
    { id: 'cuba50', nome: 'Sink 500 × 500 × 250', valores: { L: 500, P: 500, A: 250 } },
    { id: 'cuba34', nome: 'Sink 340 × 340 × 170', valores: { L: 340, P: 340, A: 170 } },
  ],
  tipoPadrao: 'cuba40',
});

export const FAMILIA_CUBA_EMBUTIR: Familia = nova({
  id: 'fam_cuba_embutir',
  nome: 'Rectangular undermount sink',
  categoria: 'loucas',
  descricao: 'Rectangular undermount sink with a 30 mm support flange and a flat-sheet bowl below, in stainless or another material (stainless by default).',
  parametros: [
    comprimento('L', 'Width', 500, 400, 900),
    comprimento('A', 'Total height', 180, 120, 300),
    comprimento('P', 'Depth', 400, 300, 550),
    comprimento('e', 'Sheet thickness', 2, 1, 5, 1),
    material('materialCuba', 'Sink material', 'mat_metal'),
  ],
  pecas: [
    chapaZ('abaFrente', 'Front flange', 'tampo', '0', '0', 'A - e', 'L', '30', 'e', 'materialCuba'),
    chapaZ('abaFundo', 'Back flange', 'tampo', '0', 'P - 30', 'A - e', 'L', '30', 'e', 'materialCuba'),
    chapaZ('abaEsq', 'Left flange', 'tampo', '0', '30', 'A - e', '30', 'P - 60', 'e', 'materialCuba'),
    chapaZ('abaDir', 'Right flange', 'tampo', 'L - 30', '30', 'A - e', '30', 'P - 60', 'e', 'materialCuba'),
    chapaZ('fundoCuba', 'Basin bottom', 'base', '30 + e', '30 + e', '0', 'L - 60 - 2 * e', 'P - 60 - 2 * e', 'e', 'materialCuba'),
    placaY('paredeFrente', 'Front wall', 'painel', '30', '30', '0', 'L - 60', 'A - e', 'e', 'materialCuba'),
    placaY('paredeFundo', 'Back wall', 'painel', '30', 'P - 30 - e', '0', 'L - 60', 'A - e', 'e', 'materialCuba'),
    placaX('paredeEsq', 'Left wall', 'lateral', '30', '30 + e', '0', 'P - 60 - 2 * e', 'A - e', 'e', 'materialCuba'),
    placaX('paredeDir', 'Right wall', 'lateral', 'L - 30 - e', '30 + e', '0', 'P - 60 - 2 * e', 'A - e', 'e', 'materialCuba'),
  ],
  tipos: [
    { id: 'embutir50', nome: 'Sink 500 × 400 × 180', valores: { L: 500, P: 400, A: 180 } },
    { id: 'embutir60', nome: 'Sink 600 × 450 × 200', valores: { L: 600, P: 450, A: 200 } },
    { id: 'embutir_dupla', nome: 'Large sink 800 × 450 × 200', valores: { L: 800, P: 450, A: 200 } },
  ],
  tipoPadrao: 'embutir50',
});

export const FAMILIA_BANCADA_CUBA: Familia = nova({
  id: 'fam_bancada_recorte_cuba',
  nome: 'Benchtop with sink cut-out',
  categoria: 'loucas',
  descricao: 'Stone benchtop with a (void) cut-out for the sink, optional splashback and a flat-sheet bowl below. The benchtop\'s support height is the sink depth.',
  parametros: [
    comprimento('L', 'Width', 1200, 600, 3000),
    comprimento('A', 'Total height', 310, 210, 450),
    comprimento('P', 'Depth', 550, 400, 700),
    comprimento('cuW', 'Basin width', 400, 300, 600),
    comprimento('cuP', 'Sink depth (in plan)', 340, 250, 450),
    derivado('prof', 'Basin depth', '180'),
    derivado('hRb', 'Splashback height', 'A - prof - 30'),
    derivado('cx', 'Basin start X', '(L - cuW) / 2'),
    derivado('cy', 'Basin start Y', '(P - cuP) / 2'),
  ],
  pecas: [
    chapaZ('tampo', 'Quartz benchtop', 'tampo', '0', '0', 'prof', 'L', 'P', '30', 'mat_quartzo'),
    chapaZ('recorte', 'Sink cut-out', 'tampo', 'cx', 'cy', 'prof', 'cuW', 'cuP', '30', 'mat_quartzo', { vazio: true }),
    chapaZ('rodabanca', 'Splashback', 'tampo', '0', 'P - 20', 'prof + 30', 'L', '20', 'hRb', 'mat_quartzo', { quando: 'hRb > 0' }),
    placaY('cubaFrente', 'Sink: front wall', 'painel', 'cx', 'cy', '0', 'cuW', 'prof', '10', IN),
    placaY('cubaFundo', 'Sink: back wall', 'painel', 'cx', 'cy + cuP - 10', '0', 'cuW', 'prof', '10', IN),
    placaX('cubaEsq', 'Sink: left wall', 'lateral', 'cx', 'cy + 10', '0', 'cuP - 20', 'prof', '10', IN),
    placaX('cubaDir', 'Sink: right wall', 'lateral', 'cx + cuW - 10', 'cy + 10', '0', 'cuP - 20', 'prof', '10', IN),
    chapaZ('cubaFundoP', 'Sink: bottom', 'base', 'cx + 10', 'cy + 10', '0', 'cuW - 20', 'cuP - 20', '10', IN),
  ],
  tipos: [
    { id: 'bancada120', nome: 'Benchtop 1200 × 550', valores: { L: 1200, P: 550, A: 310 } },
    { id: 'bancada180', nome: 'Benchtop 1800 × 600 with splashback', valores: { L: 1800, P: 600, A: 360 } },
    { id: 'bancada80', nome: 'Bathroom benchtop 800 × 480', valores: { L: 800, P: 480, A: 240, cuW: 350, cuP: 300 } },
  ],
  tipoPadrao: 'bancada120',
});

export const FAMILIA_BOX_RETO: Familia = nova({
  id: 'fam_box_reto',
  nome: 'Straight glass shower screen',
  categoria: 'loucas',
  descricao: 'Straight shower screen: one fixed panel and one sliding glass door (clear by default; switch to the door finish), with aluminium bottom and top tracks.',
  parametros: [
    comprimento('L', 'Width', 1200, 700, 1800),
    comprimento('A', 'Height', 1900, 1800, 2100),
    comprimento('P', 'Track depth', 40, 40, 80, 5),
    comprimento('ev', 'Glass thickness', 8, 6, 10, 1),
  ],
  pecas: [
    bloco('trilhoInferior', 'Bottom track', '0', '0', '0', 'L', 'P', '20', IN),
    bloco('trilhoSuperior', 'Top track', '0', '0', 'A - 20', 'L', 'P', '20', IN),
    placaY('fixo', 'Fixed glass', 'painel', '0', 'P / 2 - ev - 1', '20', 'L / 2', 'A - 40', 'ev', VI),
    placaY('porta', 'Sliding door', 'porta', 'L / 2 - 20', 'P / 2 + 1', '20', 'L / 2 + 20', 'A - 40', 'ev', VI),
    bloco('puxador', 'Puxador', 'L / 2 - 20', 'P / 2 + 1 + ev', 'A * 0.5', '15', '5', '300', IN),
  ],
  ferragens: [{ id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '8' }],
  tipos: [
    { id: 'box120', nome: 'Box 1200 × 1900', valores: { L: 1200, A: 1900 } },
    { id: 'box100', nome: 'Box 1000 × 1900', valores: { L: 1000, A: 1900 } },
    { id: 'box160', nome: 'Box 1600 × 2000', valores: { L: 1600, A: 2000 } },
  ],
  tipoPadrao: 'box120',
});

export const FAMILIA_BOX_CANTO: Familia = nova({
  id: 'fam_box_canto',
  nome: 'Corner glass shower screen',
  categoria: 'loucas',
  descricao: 'L-shaped corner shower screen: hinged door and fixed panel at the front and a fixed side panel on the right, in clear glass, with aluminium bottom and top tracks. Use M to mirror.',
  parametros: [
    comprimento('L', 'Width', 900, 700, 1400),
    comprimento('A', 'Height', 1900, 1800, 2100),
    comprimento('P', 'Depth', 900, 700, 1400),
    comprimento('ev', 'Glass thickness', 8, 6, 10, 1),
  ],
  pecas: [
    bloco('trilhoFrente', 'Bottom front track', '0', '0', '0', 'L', '30', '20', IN),
    bloco('trilhoLateral', 'Bottom side track', 'L - 30', '30', '0', '30', 'P - 30', '20', IN),
    bloco('trilhoFrenteSup', 'Top front track', '0', '0', 'A - 20', 'L', '30', '20', IN),
    bloco('trilhoLateralSup', 'Top side track', 'L - 30', '30', 'A - 20', '30', 'P - 30', '20', IN),
    placaY('porta', 'Hinged door', 'porta', '0', '10', '20', 'L * 0.5', 'A - 40', 'ev', VI),
    placaY('fixoFrente', 'Front fixed panel', 'painel', 'L * 0.5', '10', '20', 'L * 0.5', 'A - 40', 'ev', VI),
    placaX('fixoLateral', 'Side fixed panel', 'painel', 'L - 30 + 10', '30', '20', 'P - 30', 'A - 40', 'ev', VI),
    bloco('puxador', 'Puxador', 'L * 0.5 - 40', '0', 'A * 0.5', '15', '10', '300', IN),
  ],
  ferragens: [{ id: 'dobradica', nome: '35 mm hinge', quantidade: '(A - 40) <= 900 ? 2 : ((A - 40) <= 1600 ? 3 : ((A - 40) <= 2200 ? 4 : 5))' }],
  tipos: [
    { id: 'canto90', nome: 'Corner shower 900 × 900', valores: { L: 900, P: 900 } },
    { id: 'canto120', nome: 'Corner shower 1200 × 900', valores: { L: 1200, P: 900 } },
    { id: 'canto80', nome: 'Corner shower 800 × 800', valores: { L: 800, P: 800 } },
  ],
  tipoPadrao: 'canto90',
});

export const FAMILIA_PRATELEIRA_BANHEIRO: Familia = nova({
  id: 'fam_prateleira_banheiro',
  nome: 'Shelf and towel rail',
  categoria: 'loucas',
  descricao: 'Bathroom wall accessory: glass shelf with two brackets, towel rail or both together, in stainless steel and clear glass.',
  hospedagem: 'parede',
  parametros: [
    comprimento('L', 'Length', 600, 300, 1000),
    comprimento('A', 'Height', 150, 100, 300),
    comprimento('P', 'Depth', 120, 60, 200),
    enumerado('modelo', 'Model', 'prateleira', [['prateleira', 'Glass shelf'], ['barra', 'Porta-toalha'], ['conjunto', 'Shelf with towel rail']]),
  ],
  pecas: [
    chapaZ('vidro', 'Glass shelf', 'prateleira', '0', '0', 'A - 8', 'L', 'P', '8', VI, { quando: 'modelo != "barra"' }),
    bloco('suporteE', 'Left bracket', '30', '0', '0', '20', 'P', 'A - 8', IN, { quando: 'modelo == "prateleira"' }),
    bloco('suporteD', 'Right bracket', 'L - 50', '0', '0', '20', 'P', 'A - 8', IN, { quando: 'modelo == "prateleira"' }),
    bloco('barraToalha', 'Towel rail', '20', 'P - 40', 'A * 0.5', 'L - 40', '20', '20', IN, { quando: 'modelo == "barra"' }),
    bloco('pontaE', 'Rail left bracket', '0', 'P - 60', 'A * 0.5 - 10', '20', '60', '40', IN, { quando: 'modelo == "barra"' }),
    bloco('pontaD', 'Rail right bracket', 'L - 20', 'P - 60', 'A * 0.5 - 10', '20', '60', '40', IN, { quando: 'modelo == "barra"' }),
    bloco('barraConjunto', 'Rail under the shelf', '30', 'P - 40', 'A * 0.3', 'L - 60', '20', '20', IN, { quando: 'modelo == "conjunto"' }),
    bloco('apoioE', 'Set left support', '30', '0', 'A * 0.3 + 20', '20', 'P', 'A - 8 - A * 0.3 - 20', IN, { quando: 'modelo == "conjunto"' }),
    bloco('apoioD', 'Set right support', 'L - 50', '0', 'A * 0.3 + 20', '20', 'P', 'A - 8 - A * 0.3 - 20', IN, { quando: 'modelo == "conjunto"' }),
  ],
  tipos: [
    { id: 'prateleira60', nome: 'Glass shelf 600', valores: { L: 600, A: 100, P: 120, modelo: 'prateleira' } },
    { id: 'toalheiro60', nome: 'Towel rail 600', valores: { L: 600, A: 150, P: 100, modelo: 'barra' } },
    { id: 'conjunto80', nome: 'Shelf with towel rail 800', valores: { L: 800, A: 250, P: 140, modelo: 'conjunto' } },
  ],
  tipoPadrao: 'prateleira60',
});

export const FAMILIA_ESPELHO_MOLDURA: Familia = nova({
  id: 'fam_espelho_moldura',
  nome: 'Framed mirror',
  categoria: 'loucas',
  descricao: 'Rectangular mirror with a four-piece timber frame (switch to the body finish for metal or black) and 6 mm mirror glass at the back.',
  hospedagem: 'parede',
  parametros: [
    comprimento('L', 'Width', 600, 300, 1800),
    comprimento('A', 'Height', 900, 300, 2000),
    comprimento('P', 'Frame depth', 40, 20, 80, 5),
    comprimento('mW', 'Frame width', 40, 20, 100, 5),
  ],
  pecas: [
    bloco('molduraInf', 'Bottom frame', '0', '0', '0', 'L', 'P', 'mW', 'madeira_macica'),
    bloco('molduraSup', 'Top frame', '0', '0', 'A - mW', 'L', 'P', 'mW', 'madeira_macica'),
    bloco('molduraEsq', 'Left frame', '0', '0', 'mW', 'mW', 'P', 'A - 2 * mW', 'madeira_macica'),
    bloco('molduraDir', 'Right frame', 'L - mW', '0', 'mW', 'mW', 'P', 'A - 2 * mW', 'madeira_macica'),
    placaY('vidro', 'Mirror glass', 'painel', 'mW', 'P - 12', 'mW', 'L - 2 * mW', 'A - 2 * mW', '6', 'mat_espelho'),
  ],
  tipos: [
    { id: 'espelho60x90', nome: 'Mirror 600 × 900', valores: { L: 600, A: 900 } },
    { id: 'espelho40x60', nome: 'Mirror 400 × 600 (bathroom)', valores: { L: 400, A: 600 } },
    { id: 'espelho_corpo', nome: 'Full-length mirror 500 × 1600', valores: { L: 500, A: 1600, mW: 50 } },
  ],
  tipoPadrao: 'espelho60x90',
});

export const LOUCAS_NOVAS: Familia[] = [
  FAMILIA_CUBA_INOX, FAMILIA_CUBA_EMBUTIR, FAMILIA_BANCADA_CUBA, FAMILIA_BOX_RETO, FAMILIA_BOX_CANTO, FAMILIA_PRATELEIRA_BANHEIRO, FAMILIA_ESPELHO_MOLDURA,
];
