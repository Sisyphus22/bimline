import type { Familia, Peca, Tipo } from '../tipos.ts';
import { PECAS_BASE } from './cozinhaBases.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, enumerado, familia, FITA } from './cozinhaComum.ts';

/*
 * Torres de cozinha (ficha E7-cozinha): torre de forno e paneleiro. Medidas em milímetros; as folgas e as cotas do nicho
 * são PROPOSTAS do Bimline, a validar com marceneiro ou fabricante do forno (ADR 0049 R5).
 */

const TAMPAS = [
  { valor: 'sem', rotulo: 'No top' },
  { valor: 'comum', rotulo: 'Standard (25 mm)' },
  { valor: 'engrossado', rotulo: 'Engrossado (38 mm)' },
];

const PECAS_TORRE_FORNO: Peca[] = [
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'A - esp'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'yFundo', 'zBase'], tamanho: ['L - 2 * esp', 'A - esp - zBase'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
  { id: 'rodap', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a', quando: 'rodape > 0' },
  { id: 'divBaixa', nome: 'Oven lower divider', papel: 'divisoria', eixo: 'z', origem: ['esp', '0', 'zNicho - esp'], tamanho: ['L - 2 * esp', 'yFundo'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'divAlta', nome: 'Oven upper divider', papel: 'divisoria', eixo: 'z', origem: ['esp', '0', 'zFornoTopo'], tamanho: ['L - 2 * esp', 'yFundo'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'portaBaixa', nome: 'Lower door', papel: 'porta', eixo: 'y', origem: ['2', '-18', 'zBase + 2'], tamanho: ['L - 4', 'hBaixo - 4'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b' },
  { id: 'puxadorBaixo', nome: 'Bottom handle', papel: 'generica', eixo: 'y', origem: ['L - 28', '-30', 'zBase + hBaixo - 20 - min(160, hBaixo - 50)'], tamanho: ['12', 'min(160, hBaixo - 50)'], espessura: '12', material: 'mat_metal' },
  { id: 'portaAlta', nome: 'Upper door', papel: 'porta', eixo: 'y', origem: ['2', '-18', 'zFornoTopo + esp'], tamanho: ['L - 4', 'hCima - esp - 2'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b' },
  { id: 'puxadorAlto', nome: 'Top handle', papel: 'generica', eixo: 'y', origem: ['L - 28', '-30', 'zFornoTopo + esp + 20'], tamanho: ['12', 'min(160, max(40, hCima - esp - 42))'], espessura: '12', material: 'mat_metal' },
];

const TIPOS_TORRE_FORNO: Tipo[] = [
  { id: 'T60', nome: 'Oven tower 60', valores: { L: 600 } },
  { id: 'T70', nome: 'Oven tower 70', valores: { L: 700 } },
];

/** Torre alta com nicho de forno aberto, porta inferior e porta superior. */
export const FAMILIA_TORRE_FORNO: Familia = familia({
  id: 'fam_torre_forno',
  nome: 'Oven tower',
  descricao: 'Tall kitchen tower with an open oven niche, a lower cabinet and an upper cabinet.',
  parametros: [
    comprimento('L', 'Width', 600, 350, 1400, 10),
    comprimento('A', 'Height', 2100, 1400, 2700, 10),
    comprimento('P', 'Depth', 580, 350, 950, 10),
    comprimento('hForno', 'Oven niche height', 600, 500, 700, 10, 'tipo'),
    comprimento('rodape', 'Kickboard height', 100, 80, 120, 10, 'tipo'),
    chapaCorpo(),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('zBase', 'Base top height', 'rodape + esp'),
    derivado('interior', 'Inner height between base and top', 'A - esp - zBase'),
    derivado('hBaixo', 'Lower compartment height', 'clamp(interior * 0.25, 300, 800)'),
    derivado('zNicho', 'Oven niche bottom height', 'zBase + hBaixo'),
    derivado('zFornoTopo', 'Oven niche top height', 'zNicho + hForno'),
    derivado('hCima', 'Upper compartment height', 'A - esp - zFornoTopo'),
    derivado('yFundo', 'Back front face (Y)', 'P - 21'),
  ],
  pecas: PECAS_TORRE_FORNO,
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(hBaixo - 4 <= 900 ? 2 : hBaixo - 4 <= 1600 ? 3 : hBaixo - 4 <= 2200 ? 4 : 5) + (hCima - esp - 2 <= 900 ? 2 : hCima - esp - 2 <= 1600 ? 3 : hCima - esp - 2 <= 2200 ? 4 : 5)' },
    { id: 'puxador', nome: 'Handle', quantidade: '2' },
  ],
  conectores: conectoresDe('torre'),
  tipos: TIPOS_TORRE_FORNO,
  tipoPadrao: 'T60',
});

const TIPOS_PANELEIRO: Tipo[] = [
  { id: 'PL40', nome: 'Paneleiro 40', valores: { L: 400 } },
  { id: 'PL50', nome: 'Paneleiro 50', valores: { L: 500 } },
];

/** Torre baixa com quatro gavetas altas e carcaça completa. */
export const FAMILIA_PANELEIRO: Familia = familia({
  id: 'fam_paneleiro',
  nome: 'Pantry cabinet',
  descricao: 'Low kitchen tower with a full carcass and four tall stacked drawers.',
  parametros: [
    comprimento('L', 'Width', 400, 250, 1200, 10),
    comprimento('A', 'Height', 900, 600, 2400, 10),
    comprimento('P', 'Depth', 560, 250, 950, 10),
    comprimento('rodape', 'Kickboard height', 100, 80, 120, 10, 'tipo'),
    chapaCorpo(),
    enumerado('tampo', 'Top', 'comum', TAMPAS),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('tampoEsp', 'Top thickness', 'tampo == "sem" ? 0 : (tampo == "comum" ? 25 : 38)'),
    derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
    derivado('zBase', 'Base top height', 'rodape + esp'),
    derivado('vao', 'Usable inner space', 'hCorpo - zBase'),
    derivado('yFundo', 'Back front face (Y)', 'P - 21'),
    derivado('li', 'Inner width', 'L - 2 * esp'),
    derivado('pg', 'Drawer depth', 'P - 30'),
    derivado('hG', 'Height of each drawer', 'floor(vao / 4)'),
  ],
  pecas: PECAS_BASE,
  aninhados: [
    {
      id: 'gaveta',
      nome: 'Drawer',
      familiaId: 'fam_gaveta',
      tipoId: 'alta',
      valores: { L: 'li', A: 'hG', P: 'pg' },
      origem: ['esp', '0', 'zBase + (i - 1) * hG'],
      repetir: '4',
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '4' },
    { id: 'puxador', nome: 'Handle', quantidade: '4' },
  ],
  conectores: conectoresDe('torre'),
  tipos: TIPOS_PANELEIRO,
  tipoPadrao: 'PL40',
});

