import type { Familia } from '../tipos.ts';
import {
  criarAltoPadrao,
  FAMILIA_AEREO_VIDRO,
  FAMILIA_BALCAO_CAVA,
  FAMILIA_CRISTALEIRA_VIDRO,
  FAMILIA_ILHA_GOURMET,
} from './altoPadraoCozinha.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA, inteiro } from './cozinhaComum.ts';

/*
 * Linha Alto Padrão (dormitório, living e banho) + registro consolidado `ALTO_PADRAO`.
 * Medidas em milímetros; validação completa via `validarFamilia` e `biblioteca.test.ts`.
 */

export {
  FAMILIA_AEREO_VIDRO,
  FAMILIA_BALCAO_CAVA,
  FAMILIA_CRISTALEIRA_VIDRO,
  FAMILIA_ILHA_GOURMET,
};

// ───────────────────────── 5. Roupeiro Piso-Teto Portas de Correr ─────────────────────────

export const FAMILIA_ROUPEIRO_CORRER: Familia = criarAltoPadrao({
  id: 'fam_roupeiro_correr',
  nome: 'Floor-to-Ceiling Wardrobe with Sliding Doors',
  descricao: 'High-end floor-to-ceiling wardrobe with 2 or 3 sliding doors with vertical metal profiles, top storage and a central divider.',
  parametros: [
    comprimento('L', 'Width', 2200, 1200, 3600, 10),
    comprimento('A', 'Height', 2500, 1800, 2800, 10),
    comprimento('P', 'Depth', 650, 500, 850, 10),
    comprimento('rodape', 'Kickboard height', 80, 0, 150, 10, 'tipo'),
    inteiro('nFolhas', 'Sliding leaves', 2, 2, 3),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('zBase', 'Base top', 'rodape + esp'),
    derivado('zMaleiro', 'Top storage height', 'A - esp - clamp(A * 0.18, 320, 480)'),
    derivado('lInt', 'Inner opening width', 'L - 2 * esp'),
    derivado('lVaoFolhas', 'Usable width for the leaves', 'lInt - 2'),
    derivado('wFolha', 'Width of each leaf', '(lVaoFolhas + (nFolhas - 1) * 20) / nFolhas'),
    derivado('passoFolha', 'Horizontal step between leaves', '(lVaoFolhas - wFolha) / (nFolhas - 1)'),
    derivado('zFolha', 'Leaf bottom height', 'zBase + 8'),
    derivado('hFolha', 'Leaf height', 'A - esp - 12 - zFolha'),
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'A - esp'], tamanho: ['lInt', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zBase'], tamanho: ['lInt', 'A - esp - zBase'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
    { id: 'rodap', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['lInt', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, quando: 'rodape > 0' },
    { id: 'pratMaleiro', nome: 'Top storage shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '45', 'zMaleiro'], tamanho: ['lInt', 'P - 51'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'divC', nome: 'Central divider', papel: 'divisoria', eixo: 'x', origem: ['L / 2 - esp / 2', '45', 'zBase'], tamanho: ['P - 51', 'zMaleiro - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'pratDir', nome: 'Inner shelf', papel: 'prateleira', eixo: 'z', origem: ['L / 2 + esp / 2', '45', 'zBase + i * (zMaleiro - zBase - 2 * esp) / 3 + (i - 1) * esp'], tamanho: ['L / 2 - 1.5 * esp', 'P - 51'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, repetir: '2' },
    { id: 'cabideiro', nome: 'Metal hanging rail', papel: 'bloco', eixo: 'z', origem: ['esp', '200', 'zMaleiro - 70'], tamanho: ['L / 2 - 1.5 * esp', '30'], espessura: '24', material: 'mat_metal' },
    { id: 'trilhoInf', nome: 'Bottom track', papel: 'generica', eixo: 'z', origem: ['esp', '0', 'zBase'], tamanho: ['lInt', '44'], espessura: '8', material: 'mat_metal' },
    { id: 'trilhoSup', nome: 'Top track', papel: 'generica', eixo: 'z', origem: ['esp', '0', 'A - esp - 12'], tamanho: ['lInt', '44'], espessura: '12', material: 'mat_metal' },
    { id: 'perfE', nome: 'Leaf left profile', papel: 'generica', eixo: 'y', origem: ['esp + 1 + (i - 1) * passoFolha', 'i == 2 ? 22 : 2', 'zFolha'], tamanho: ['22', 'hFolha'], espessura: '18', material: 'mat_metal', repetir: 'nFolhas' },
    { id: 'perfD', nome: 'Leaf right profile', papel: 'generica', eixo: 'y', origem: ['esp + 1 + (i - 1) * passoFolha + wFolha - 22', 'i == 2 ? 22 : 2', 'zFolha'], tamanho: ['22', 'hFolha'], espessura: '18', material: 'mat_metal', repetir: 'nFolhas' },
    { id: 'porta', nome: 'Sliding leaf', papel: 'porta', eixo: 'y', origem: ['esp + 1 + (i - 1) * passoFolha + 22', 'i == 2 ? 22 : 2', 'zFolha'], tamanho: ['wFolha - 44', 'hFolha'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b', repetir: 'nFolhas' },
  ],
  ferragens: [
    { id: 'puxador', nome: 'Floor-to-ceiling handle profile', quantidade: '2 * nFolhas' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '8' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '16' },
  ],
  conectores: conectoresDe('torre'),
  tipos: [
    { id: 'rc200', nome: 'Sliding Wardrobe 2.00 m (2 leaves)', valores: { L: 2000, nFolhas: 2 } },
    { id: 'rc220', nome: 'Sliding Wardrobe 2.20 m (2 leaves)', valores: { L: 2200, nFolhas: 2 } },
    { id: 'rc280', nome: 'Sliding Wardrobe 2.80 m (3 leaves)', valores: { L: 2800, nFolhas: 3 } },
  ],
  tipoPadrao: 'rc220',
});

// ───────────────────────── 6. Painel Ripado TV + Rack Suspenso ─────────────────────────

export const FAMILIA_PAINEL_RIPADO_RACK: Familia = criarAltoPadrao({
  id: 'fam_painel_ripado_rack',
  nome: 'Slatted TV Panel + Floating Unit',
  descricao: 'Floor-to-ceiling vertical slatted panel set with a feature area for the TV and a floating lower unit with three drawers and profile handles.',
  categoria: 'mobiliario',
  hospedagem: 'parede',
  parametros: [
    comprimento('L', 'Width', 2200, 1200, 3600, 10),
    comprimento('A', 'Height', 2200, 1400, 2800, 10),
    comprimento('P', 'Depth', 380, 280, 600, 10),
    comprimento('zRack', 'Unit height above the floor', 250, 150, 450, 10, 'tipo'),
    comprimento('hRack', 'Floating unit height', 320, 220, 450, 10, 'tipo'),
    comprimento('largRipa', 'Slat width', 45, 25, 80, 5, 'tipo'),
    comprimento('vaoRipa', 'Gap between slats', 15, 5, 40, 5, 'tipo'),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('zTopoRack', 'Floating unit top', 'zRack + hRack'),
    derivado('pRack', 'Unit depth', 'P - esp'),
    derivado('wGav', 'Width of each drawer', '(L - 4 * esp) / 3'),
    derivado('hGav', 'Drawer front height', 'hRack - 2 * esp - 4'),
    derivado('pGav', 'Drawer depth', 'pRack - 20'),
    derivado('nRipas', 'Number of vertical slats', 'min(64, floor((L + vaoRipa) / (largRipa + vaoRipa)))'),
    derivado('xRipas', 'Slats start X', '(L - (nRipas * largRipa + (nRipas - 1) * vaoRipa)) / 2'),
  ],
  pecas: [
    { id: 'painelBase', nome: 'Back panel', papel: 'painel', eixo: 'y', origem: ['0', 'P - esp', 'zRack'], tamanho: ['L', 'A - zRack'], espessura: 'esp', material: 'corpo', veio: 'a' },
    { id: 'ripa', nome: 'Vertical slat', papel: 'painel', eixo: 'x', origem: ['xRipas + (i - 1) * (largRipa + vaoRipa)', 'P - esp - 22', 'zTopoRack'], tamanho: ['22', 'A - zTopoRack'], espessura: 'largRipa', material: 'corpo', repetir: 'nRipas' },
    { id: 'painelTv', nome: 'Plain TV panel', papel: 'painel', eixo: 'y', origem: ['L * 0.18', 'P - esp - 40', 'zTopoRack + 100'], tamanho: ['L * 0.64', 'A - zTopoRack - 200'], espessura: '18', material: 'mat_pedra_escura', fita: { n: FITA, s: FITA, l: FITA, o: FITA } },
    { id: 'baseRack', nome: 'Unit base', papel: 'base', eixo: 'z', origem: ['0', '0', 'zRack'], tamanho: ['L', 'pRack'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'topoRack', nome: 'Unit top', papel: 'tampo', eixo: 'z', origem: ['0', '0', 'zTopoRack - esp'], tamanho: ['L', 'pRack'], espessura: 'esp', material: 'mat_tampo', fita: { n: FITA } },
    { id: 'latERack', nome: 'Unit left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zRack + esp'], tamanho: ['pRack', 'hRack - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'latDRack', nome: 'Unit right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zRack + esp'], tamanho: ['pRack', 'hRack - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'div1', nome: 'Unit divider 1', papel: 'divisoria', eixo: 'x', origem: ['esp + wGav', '0', 'zRack + esp'], tamanho: ['pRack', 'hRack - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'div2', nome: 'Unit divider 2', papel: 'divisoria', eixo: 'x', origem: ['2 * esp + 2 * wGav', '0', 'zRack + esp'], tamanho: ['pRack', 'hRack - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
  ],
  aninhados: [
    {
      id: 'gavetas',
      nome: 'Unit drawer',
      familiaId: 'fam_gaveta',
      valores: { L: 'wGav', A: 'hGav', P: 'pGav' },
      origem: ['esp + (i - 1) * (wGav + esp)', '0', 'zRack + esp + 2'],
      repetir: '3',
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '3' },
    { id: 'puxador', nome: 'Profile handle', quantidade: '3' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '12' },
  ],
  conectores: conectoresDe('painel'),
  tipos: [
    { id: 'pr180', nome: 'Panel + Unit 1.80 m', valores: { L: 1800 } },
    { id: 'pr220', nome: 'Panel + Unit 2.20 m', valores: { L: 2200 } },
    { id: 'pr280', nome: 'Panel + Unit 2.80 m', valores: { L: 2800 } },
  ],
  tipoPadrao: 'pr220',
});

// ───────────────────────── 7. Bancada Banho Cuba Esculpida ─────────────────────────

export const FAMILIA_BANCADA_CUBA: Familia = criarAltoPadrao({
  id: 'fam_bancada_cuba',
  nome: 'Carved Basin Bathroom Vanity',
  descricao: 'Floating bathroom vanity with a light stone top, sunken carved basin, bronze/copper tap and handles and two large drawers.',
  parametros: [
    comprimento('L', 'Width', 1000, 600, 2400, 10),
    comprimento('A', 'Height', 600, 400, 900, 10),
    comprimento('P', 'Depth', 500, 380, 750, 10),
    comprimento('zFixacao', 'Mounting height', 300, 150, 650, 10),
    comprimento('cubaL', 'Basin width', 480, 300, 800, 10, 'tipo'),
    comprimento('cubaP', 'Basin depth', 340, 240, 480, 10, 'tipo'),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('zTop', 'Vanity top height', 'zFixacao + A'),
    derivado('hGab', 'Lower cabinet height', 'A - 125'),
    derivado('hFrente', 'Height of each large drawer front', '(hGab - esp - 6) / 2'),
    derivado('cubaLUsada', 'Basin usable width', 'clamp(cubaL, 260, L - 120)'),
    derivado('cubaPUsada', 'Basin usable depth', 'clamp(cubaP, 200, P - 120)'),
    derivado('cubaX', 'Basin start X', '(L - cubaLUsada) / 2'),
    derivado('cubaY', 'Basin start Y', '(P - cubaPUsada) / 2 + 10'),
  ],
  pecas: [
    { id: 'saiaF', nome: 'Vanity front apron', papel: 'tampo', eixo: 'y', origem: ['0', '-20', 'zTop - 120'], tamanho: ['L', '120'], espessura: '25', material: 'mat_tampo', fita: { n: FITA } },
    { id: 'saiaE', nome: 'Vanity left apron', papel: 'tampo', eixo: 'x', origem: ['0', '5', 'zTop - 120'], tamanho: ['P - 5', '95'], espessura: '25', material: 'mat_tampo' },
    { id: 'saiaD', nome: 'Vanity right apron', papel: 'tampo', eixo: 'x', origem: ['L - 25', '5', 'zTop - 120'], tamanho: ['P - 5', '95'], espessura: '25', material: 'mat_tampo' },
    { id: 'tampoEsq', nome: 'Left top', papel: 'tampo', eixo: 'z', origem: ['0', '5', 'zTop - 25'], tamanho: ['cubaX', 'P - 5'], espessura: '25', material: 'mat_tampo' },
    { id: 'tampoDir', nome: 'Right top', papel: 'tampo', eixo: 'z', origem: ['cubaX + cubaLUsada', '5', 'zTop - 25'], tamanho: ['L - cubaX - cubaLUsada', 'P - 5'], espessura: '25', material: 'mat_tampo' },
    { id: 'tampoFrente', nome: 'Basin front top', papel: 'tampo', eixo: 'z', origem: ['cubaX', '5', 'zTop - 25'], tamanho: ['cubaLUsada', 'cubaY - 5'], espessura: '25', material: 'mat_tampo' },
    { id: 'tampoFundo', nome: 'Basin back top', papel: 'tampo', eixo: 'z', origem: ['cubaX', 'cubaY + cubaPUsada', 'zTop - 25'], tamanho: ['cubaLUsada', 'P - cubaY - cubaPUsada'], espessura: '25', material: 'mat_tampo' },
    { id: 'cubaFundo', nome: 'Carved basin bottom', papel: 'tampo', eixo: 'z', origem: ['cubaX', 'cubaY', 'zTop - 115'], tamanho: ['cubaLUsada', 'cubaPUsada'], espessura: '20', material: 'mat_tampo' },
    { id: 'cubaParedeE', nome: 'Basin left wall', papel: 'tampo', eixo: 'x', origem: ['cubaX', 'cubaY', 'zTop - 95'], tamanho: ['cubaPUsada', '70'], espessura: '15', material: 'mat_tampo' },
    { id: 'cubaParedeD', nome: 'Basin right wall', papel: 'tampo', eixo: 'x', origem: ['cubaX + cubaLUsada - 15', 'cubaY', 'zTop - 95'], tamanho: ['cubaPUsada', '70'], espessura: '15', material: 'mat_tampo' },
    { id: 'cubaParedeF', nome: 'Basin front wall', papel: 'tampo', eixo: 'y', origem: ['cubaX + 15', 'cubaY', 'zTop - 95'], tamanho: ['cubaLUsada - 30', '70'], espessura: '15', material: 'mat_tampo' },
    { id: 'cubaParedeT', nome: 'Basin back wall', papel: 'tampo', eixo: 'y', origem: ['cubaX + 15', 'cubaY + cubaPUsada - 15', 'zTop - 95'], tamanho: ['cubaLUsada - 30', '70'], espessura: '15', material: 'mat_tampo' },
    { id: 'ralo', nome: 'Bronze waste valve', papel: 'generica', eixo: 'z', origem: ['L / 2 - 22', 'cubaY + cubaPUsada / 2 - 22', 'zTop - 95'], tamanho: ['44', '44'], espessura: '4', material: 'mat_cobre' },
    { id: 'torneiraBase', nome: 'Bronze tap body', papel: 'generica', eixo: 'z', origem: ['L / 2 - 15', 'cubaY + cubaPUsada + 15', 'zTop'], tamanho: ['30', '30'], espessura: '140', material: 'mat_cobre' },
    { id: 'torneiraBica', nome: 'Bronze tap spout', papel: 'generica', eixo: 'z', origem: ['L / 2 - 11', 'cubaY + cubaPUsada - 45', 'zTop + 140'], tamanho: ['22', '90'], espessura: '16', material: 'mat_cobre' },
    { id: 'base', nome: 'Cabinet base', papel: 'base', eixo: 'z', origem: ['0', '0', 'zFixacao'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zFixacao + esp'], tamanho: ['P', 'hGab - esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zFixacao + esp'], tamanho: ['P', 'hGab - esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'fundo', nome: 'Cabinet back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zFixacao + esp'], tamanho: ['L - 2 * esp', 'hGab - esp'], espessura: '6', material: 'mat_fundo' },
    { id: 'frenteGav', nome: 'Large drawer front', papel: 'frente_gaveta', eixo: 'y', origem: ['2', '-18', 'zFixacao + esp + 2 + (i - 1) * (hFrente + 2)'], tamanho: ['L - 4', 'hFrente'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, repetir: '2' },
    { id: 'puxadorGav', nome: 'Puxador bronze', papel: 'generica', eixo: 'y', origem: ['(L - min(L - 80, 280)) / 2', '-28', 'zFixacao + esp + 2 + (i - 1) * (hFrente + 2) + hFrente - 24'], tamanho: ['min(L - 80, 280)', '12'], espessura: '10', material: 'mat_cobre', repetir: '2' },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '2' },
    { id: 'puxador', nome: 'Puxador bronze', quantidade: '2' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
  ],
  conectores: conectoresDe('base'),
  tipos: [
    { id: 'banho80', nome: 'Carved Basin Vanity 80', valores: { L: 800 } },
    { id: 'banho100', nome: 'Carved Basin Vanity 100', valores: { L: 1000 } },
    { id: 'banho120', nome: 'Carved Basin Vanity 120', valores: { L: 1200 } },
  ],
  tipoPadrao: 'banho100',
});

export const ALTO_PADRAO: readonly Familia[] = [
  FAMILIA_ILHA_GOURMET,
  FAMILIA_CRISTALEIRA_VIDRO,
  FAMILIA_BALCAO_CAVA,
  FAMILIA_AEREO_VIDRO,
  FAMILIA_ROUPEIRO_CORRER,
  FAMILIA_PAINEL_RIPADO_RACK,
  FAMILIA_BANCADA_CUBA,
];
