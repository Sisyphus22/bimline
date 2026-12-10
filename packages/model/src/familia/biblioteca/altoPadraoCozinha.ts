import {
  FAMILIA_FORMATO,
  FAMILIA_VERSAO,
  type Aninhado,
  type CategoriaFamilia,
  type Conector,
  type Familia,
  type Ferragem,
  type Hospedagem,
  type Parametro,
  type Peca,
  type Tipo,
} from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA, inteiro } from './cozinhaComum.ts';
import { comEscolhas } from './escolhas.ts';

/*
 * Linha Alto Padrão (cozinha e cristaleira): módulos com cascata de pedra, vidro reflecta fumê e perfil cava contínuo.
 * Medidas em milímetros; validação completa via `validarFamilia` e `biblioteca.test.ts`.
 */

export interface ConfigAltoPadrao {
  id: string;
  nome: string;
  descricao: string;
  categoria?: CategoriaFamilia;
  hospedagem?: Hospedagem;
  parametros: Parametro[];
  pecas: Peca[];
  aninhados?: Aninhado[];
  ferragens: Ferragem[];
  conectores: Conector[];
  tipos: Tipo[];
  tipoPadrao: string;
}

export const criarAltoPadrao = (cfg: ConfigAltoPadrao): Familia =>
  comEscolhas({
    formato: FAMILIA_FORMATO,
    versao: FAMILIA_VERSAO,
    id: cfg.id,
    nome: cfg.nome,
    categoria: cfg.categoria ?? 'marcenaria',
    descricao: cfg.descricao,
    unidade: 'mm',
    hospedagem: cfg.hospedagem ?? 'nivel',
    origem: 'canto',
    parametros: cfg.parametros,
    planos: [],
    pecas: cfg.pecas,
    aninhados: cfg.aninhados ?? [],
    ferragens: cfg.ferragens,
    conectores: cfg.conectores,
    tipos: cfg.tipos,
    tipoPadrao: cfg.tipoPadrao,
  });

// ───────────────────────── 1. Ilha Gourmet Cascata ─────────────────────────

export const FAMILIA_ILHA_GOURMET: Familia = criarAltoPadrao({
  id: 'fam_ilha_gourmet',
  nome: 'Waterfall Kitchen Island',
  descricao: 'Kitchen island with a stone waterfall top and sides, front drawers, built-in cooktop and slatted back panel.',
  parametros: [
    comprimento('L', 'Width', 1800, 1200, 3600, 10),
    comprimento('A', 'Height', 900, 750, 1100, 10),
    comprimento('P', 'Depth', 900, 700, 1300, 10),
    comprimento('rodape', 'Kickboard height', 100, 60, 150, 10, 'tipo'),
    comprimento('cooktopL', 'Cooktop width', 680, 500, 900, 10, 'tipo'),
    comprimento('cooktopP', 'Cooktop depth', 460, 350, 550, 10, 'tipo'),
    comprimento('largRipa', 'Slat width', 40, 25, 80, 5, 'tipo'),
    comprimento('vaoRipa', 'Gap between slats', 18, 8, 40, 2, 'tipo'),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('tampoEsp', 'Waterfall stone thickness', '38'),
    derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
    derivado('zBase', 'Base top height', 'rodape + esp'),
    derivado('xInt', 'Inner start between waterfalls', 'tampoEsp'),
    derivado('lInt', 'Inner width between waterfalls', 'L - 2 * tampoEsp'),
    derivado('profRipado', 'Depth reserved for the slats', '36'),
    derivado('pGab', 'Front cabinet depth', 'P - profRipado'),
    derivado('lCol', 'Width of each drawer column', '(lInt - 3 * esp) / 2'),
    derivado('hGav', 'Height of each large drawer', 'floor((hCorpo - esp - zBase) / 2)'),
    derivado('pGav', 'Drawer box depth', 'min(650, pGab - 30)'),
    derivado('nRipas', 'Number of back slats', 'min(64, floor((lInt + vaoRipa) / (largRipa + vaoRipa)))'),
    derivado('xRipas', 'Slats start X', 'xInt + (lInt - (nRipas * largRipa + (nRipas - 1) * vaoRipa)) / 2'),
    derivado('cooktopLUsado', 'Cooktop usable width', 'clamp(cooktopL, 300, L - 200)'),
    derivado('cooktopPUsado', 'Cooktop usable depth', 'clamp(cooktopP, 250, P - 200)'),
  ],
  pecas: [
    { id: 'tampo', nome: 'Stone waterfall top', papel: 'tampo', eixo: 'z', origem: ['0', '0', 'hCorpo'], tamanho: ['L', 'P'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a' },
    { id: 'cascataE', nome: 'Left waterfall', papel: 'tampo', eixo: 'x', origem: ['0', '0', '0'], tamanho: ['P', 'hCorpo'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'b' },
    { id: 'cascataD', nome: 'Right waterfall', papel: 'tampo', eixo: 'x', origem: ['L - tampoEsp', '0', '0'], tamanho: ['P', 'hCorpo'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'b' },
    { id: 'cooktopVidro', nome: 'Black glass cooktop', papel: 'generica', eixo: 'z', origem: ['(L - cooktopLUsado) / 2', '(P - cooktopPUsado) * 0.35', 'A'], tamanho: ['cooktopLUsado', 'cooktopPUsado'], espessura: '8', material: 'mat_pedra_escura' },
    { id: 'cooktopAro', nome: 'Friso cooktop', papel: 'generica', eixo: 'z', origem: ['(L - cooktopLUsado) / 2 + 40', '(P - cooktopPUsado) * 0.35 + 40', 'A + 8'], tamanho: ['cooktopLUsado - 80', 'cooktopPUsado - 80'], espessura: '4', material: 'mat_metal' },
    { id: 'rodap', nome: 'Front kickboard', papel: 'rodape', eixo: 'y', origem: ['xInt', '40', '0'], tamanho: ['lInt', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['xInt', '0', 'rodape'], tamanho: ['lInt', 'pGab'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['xInt', '0', 'zBase'], tamanho: ['pGab', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - tampoEsp - esp', '0', 'zBase'], tamanho: ['pGab', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'divC', nome: 'Central divider', papel: 'divisoria', eixo: 'x', origem: ['L / 2 - esp / 2', '0', 'zBase'], tamanho: ['pGab', 'hCorpo - esp - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA } },
    { id: 'trF', nome: 'Front rail', papel: 'travessa', eixo: 'z', origem: ['xInt + esp', '0', 'hCorpo - esp'], tamanho: ['lInt - 2 * esp', '80'], espessura: 'esp', material: 'corpo' },
    { id: 'trT', nome: 'Back rail', papel: 'travessa', eixo: 'z', origem: ['xInt + esp', 'pGab - 80', 'hCorpo - esp'], tamanho: ['lInt - 2 * esp', '80'], espessura: 'esp', material: 'corpo' },
    { id: 'painelFundo', nome: 'Slat base panel', papel: 'painel', eixo: 'y', origem: ['xInt', 'P - profRipado', '0'], tamanho: ['lInt', 'hCorpo'], espessura: '12', material: 'corpo' },
    { id: 'ripa', nome: 'Decorative slat', papel: 'painel', eixo: 'x', origem: ['xRipas + (i - 1) * (largRipa + vaoRipa)', 'P - 24', '0'], tamanho: ['24', 'hCorpo'], espessura: 'largRipa', material: 'corpo', repetir: 'nRipas' },
  ],
  aninhados: [
    {
      id: 'gavEsq',
      nome: 'Left large drawer',
      familiaId: 'fam_gaveta',
      tipoId: 'alta',
      valores: { L: 'lCol', A: 'hGav', P: 'pGav' },
      origem: ['xInt + esp', '0', 'zBase + (i - 1) * hGav'],
      repetir: '2',
    },
    {
      id: 'gavDir',
      nome: 'Right large drawer',
      familiaId: 'fam_gaveta',
      tipoId: 'alta',
      valores: { L: 'lCol', A: 'hGav', P: 'pGav' },
      origem: ['L / 2 + esp / 2', '0', 'zBase + (i - 1) * hGav'],
      repetir: '2',
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '4' },
    { id: 'puxador', nome: 'Profile handle', quantidade: '4' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '16' },
  ],
  conectores: conectoresDe('base'),
  tipos: [
    { id: 'ilha1800', nome: 'Kitchen Island 1.80 m', valores: { L: 1800, P: 900 } },
    { id: 'ilha2400', nome: 'Kitchen Island 2.40 m', valores: { L: 2400, P: 1000 } },
    { id: 'ilha3000', nome: 'Kitchen Island 3.00 m', valores: { L: 3000, P: 1100 } },
  ],
  tipoPadrao: 'ilha1800',
});

// ───────────────────────── 2. Cristaleira Vidro Reflecta ─────────────────────────

export const FAMILIA_CRISTALEIRA_VIDRO: Familia = criarAltoPadrao({
  id: 'fam_cristaleira_vidro',
  nome: 'Reflective Glass Display Cabinet',
  descricao: 'Tall display cabinet with smoked reflective glass doors, structural metal profile, glass shelves and a recessed kickboard.',
  parametros: [
    comprimento('L', 'Width', 900, 500, 1600, 10),
    comprimento('A', 'Height', 2200, 1400, 2700, 10),
    comprimento('P', 'Depth', 420, 300, 650, 10),
    comprimento('rodape', 'Kickboard height', 100, 60, 150, 10, 'tipo'),
    inteiro('nPortas', 'Doors', 2, 1, 2),
    inteiro('nPrat', 'Glass shelves', 4, 1, 6),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('zBase', 'Base top', 'rodape + esp'),
    derivado('vao', 'Inner vertical opening', 'A - esp - zBase'),
    derivado('mold', 'Metal profile width', '38'),
    derivado('hPorta', 'Total door height', 'A - rodape - 4'),
    derivado('wPorta', 'Width of each door', 'L / nPortas - 4'),
    derivado('hVidro', 'Door glass height', 'hPorta - 2 * mold'),
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'A - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'A - esp'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zBase'], tamanho: ['L - 2 * esp', 'vao'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
    { id: 'rodap', nome: 'Recessed kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, quando: 'rodape > 0' },
    { id: 'prateleira', nome: 'Glass shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '8', 'zBase + i * (vao - 8 * nPrat) / (nPrat + 1) + (i - 1) * 8'], tamanho: ['L - 2 * esp', 'P - 14'], espessura: '8', material: 'mat_vidro', repetir: 'nPrat', quando: 'nPrat > 0' },
    { id: 'porta', nome: 'Smoked reflective glass', papel: 'porta', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2 + mold', '-14', 'rodape + 2 + mold'], tamanho: ['wPorta - 2 * mold', 'hVidro'], espessura: '6', material: 'mat_vidro', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'moldEsq', nome: 'Door left profile', papel: 'generica', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2', '-20', 'rodape + 2'], tamanho: ['mold', 'hPorta'], espessura: '20', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'moldDir', nome: 'Door right profile', papel: 'generica', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2 + wPorta - mold', '-20', 'rodape + 2'], tamanho: ['mold', 'hPorta'], espessura: '20', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'moldInf', nome: 'Door bottom profile', papel: 'generica', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2 + mold', '-20', 'rodape + 2'], tamanho: ['wPorta - 2 * mold', 'mold'], espessura: '20', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'moldSup', nome: 'Door top profile', papel: 'generica', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2 + mold', '-20', 'rodape + 2 + hPorta - mold'], tamanho: ['wPorta - 2 * mold', 'mold'], espessura: '20', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'puxador', nome: 'Vertical profile handle', papel: 'generica', eixo: 'y', origem: ['i == 1 ? (nPortas == 1 ? L - 28 : L / nPortas - 26) : (i - 1) * (L / nPortas) + 14', '-30', 'rodape + clamp(hPorta * 0.4, 650, 950)'], tamanho: ['12', 'min(260, hPorta * 0.25)'], espessura: '10', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
  ],
  ferragens: [
    { id: 'dobradica', nome: 'Glass/aluminium hinge', quantidade: '(hVidro <= 900 ? 2 : hVidro <= 1600 ? 3 : hVidro <= 2200 ? 4 : 5) * nPortas', quando: 'nPortas > 0' },
    { id: 'puxador', nome: 'Aluminium profile handle', quantidade: 'nPortas', quando: 'nPortas > 0' },
    { id: 'pino', nome: 'Shelf support', quantidade: '4 * nPrat', quando: 'nPrat > 0' },
  ],
  conectores: conectoresDe('torre'),
  tipos: [
    { id: 'cris80', nome: 'Display Cabinet 80 cm', valores: { L: 800, nPortas: 2 } },
    { id: 'cris90', nome: 'Display Cabinet 90 cm', valores: { L: 900, nPortas: 2 } },
    { id: 'cris120', nome: 'Display Cabinet 120 cm', valores: { L: 1200, nPortas: 2 } },
  ],
  tipoPadrao: 'cris90',
});

// ───────────────────────── 3. Balcão Cava 2 Portas ─────────────────────────

export const FAMILIA_BALCAO_CAVA: Familia = criarAltoPadrao({
  id: 'fam_balcao_cava',
  nome: 'Base Unit with Recessed Handle, 2 Doors',
  descricao: 'Modern kitchen base unit with a continuous aluminium recessed-handle profile at the top, wide doors, an inner shelf and a stone top.',
  parametros: [
    comprimento('L', 'Width', 900, 400, 1800, 10),
    comprimento('A', 'Height', 780, 500, 1100, 10),
    comprimento('P', 'Depth', 580, 350, 850, 10),
    comprimento('rodape', 'Kickboard height', 100, 60, 150, 10, 'tipo'),
    inteiro('nPortas', 'Doors', 2, 1, 2),
    inteiro('nPrat', 'Shelves', 1, 0, 4),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('tampoEsp', 'Top thickness', '25'),
    derivado('hCava', 'Recessed handle profile height', '32'),
    derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
    derivado('zBase', 'Base top', 'rodape + esp'),
    derivado('vao', 'Inner vertical opening', 'hCorpo - esp - zBase'),
    derivado('yFundo', 'Back front face (Y)', 'P - 21'),
    derivado('hPorta', 'Door height', 'hCorpo - hCava - rodape - 4'),
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'trF', nome: 'Front rail', papel: 'travessa', eixo: 'z', origem: ['esp', '0', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo' },
    { id: 'trT', nome: 'Back rail', papel: 'travessa', eixo: 'z', origem: ['esp', 'yFundo - 80', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'yFundo', 'zBase'], tamanho: ['L - 2 * esp', 'hCorpo - zBase'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
    { id: 'rodap', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, quando: 'rodape > 0' },
    { id: 'prat', nome: 'Inner shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '20', 'zBase + i * (vao - esp * nPrat) / (nPrat + 1) + (i - 1) * esp'], tamanho: ['L - 2 * esp', 'yFundo - 20'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, repetir: 'nPrat', quando: 'nPrat > 0' },
    { id: 'perfilCava', nome: 'Aluminium recessed handle profile', papel: 'generica', eixo: 'y', origem: ['0', '-18', 'hCorpo - hCava'], tamanho: ['L', 'hCava'], espessura: '18', material: 'mat_metal' },
    { id: 'porta', nome: 'Port', papel: 'porta', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2', '-18', 'rodape + 2'], tamanho: ['L / nPortas - 4', 'hPorta'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b', repetir: 'nPortas', quando: 'nPortas > 0' },
    { id: 'tampo', nome: 'Stone top', papel: 'tampo', eixo: 'z', origem: ['0', '-20', 'hCorpo'], tamanho: ['L', 'P + 20'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a' },
  ],
  ferragens: [
    { id: 'dobradica', nome: 'Soft-close hinge', quantidade: '(hPorta <= 900 ? 2 : hPorta <= 1600 ? 3 : hPorta <= 2200 ? 4 : 5) * nPortas', quando: 'nPortas > 0' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '4 * nPrat', quando: 'nPrat > 0' },
  ],
  conectores: conectoresDe('base'),
  tipos: [
    { id: 'cava80', nome: 'Recessed Handle Base Unit 80', valores: { L: 800, nPortas: 2 } },
    { id: 'cava90', nome: 'Recessed Handle Base Unit 90', valores: { L: 900, nPortas: 2 } },
    { id: 'cava120', nome: 'Recessed Handle Base Unit 120', valores: { L: 1200, nPortas: 2 } },
  ],
  tipoPadrao: 'cava90',
});

// ───────────────────────── 4. Aéreo Basculante Vidro Reflecta ─────────────────────────

export const FAMILIA_AEREO_VIDRO: Familia = criarAltoPadrao({
  id: 'fam_aereo_vidro',
  nome: 'Lift-up Wall Unit, Reflective Glass',
  descricao: 'Floating lift-up wall cabinet with a smoked reflective glass front, metal frame, bottom handle and inner shelf.',
  parametros: [
    comprimento('L', 'Width', 900, 400, 1800, 10),
    comprimento('A', 'Height', 450, 300, 800, 10),
    comprimento('P', 'Depth', 340, 250, 550, 10),
    comprimento('zFixacao', 'Mounting height (bottom of the unit)', 1500, 1000, 2200, 10),
    inteiro('nPrat', 'Inner shelf', 1, 0, 2),
    chapaCorpo('mdf18'),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('vao', 'Inner vertical opening', 'A - 2 * esp'),
    derivado('mold', 'Metal frame width', '32'),
    derivado('wPorta', 'Front width', 'L - 4'),
    derivado('hPorta', 'Front height', 'A - 4'),
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zFixacao'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zFixacao'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', 'zFixacao'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'zFixacao + A - esp'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zFixacao + esp'], tamanho: ['L - 2 * esp', 'vao'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
    { id: 'prateleira', nome: 'Glass shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '8', 'zFixacao + esp + i * (vao - 8 * nPrat) / (nPrat + 1) + (i - 1) * 8'], tamanho: ['L - 2 * esp', 'P - 14'], espessura: '8', material: 'mat_vidro', repetir: 'nPrat', quando: 'nPrat > 0' },
    { id: 'porta', nome: 'Glass lift-up door', papel: 'porta', eixo: 'y', origem: ['2 + mold', '-14', 'zFixacao + 2 + mold'], tamanho: ['wPorta - 2 * mold', 'hPorta - 2 * mold'], espessura: '6', material: 'mat_vidro' },
    { id: 'moldEsq', nome: 'Left frame', papel: 'generica', eixo: 'y', origem: ['2', '-20', 'zFixacao + 2'], tamanho: ['mold', 'hPorta'], espessura: '20', material: 'mat_metal' },
    { id: 'moldDir', nome: 'Right frame', papel: 'generica', eixo: 'y', origem: ['2 + wPorta - mold', '-20', 'zFixacao + 2'], tamanho: ['mold', 'hPorta'], espessura: '20', material: 'mat_metal' },
    { id: 'moldInf', nome: 'Bottom frame', papel: 'generica', eixo: 'y', origem: ['2 + mold', '-20', 'zFixacao + 2'], tamanho: ['wPorta - 2 * mold', 'mold'], espessura: '20', material: 'mat_metal' },
    { id: 'moldSup', nome: 'Top frame', papel: 'generica', eixo: 'y', origem: ['2 + mold', '-20', 'zFixacao + 2 + hPorta - mold'], tamanho: ['wPorta - 2 * mold', 'mold'], espessura: '20', material: 'mat_metal' },
    { id: 'puxador', nome: 'Bottom profile handle', papel: 'generica', eixo: 'y', origem: ['(L - min(L - 40, 220)) / 2', '-28', 'zFixacao + 10'], tamanho: ['min(L - 40, 220)', '12'], espessura: '8', material: 'mat_metal' },
  ],
  ferragens: [
    { id: 'dobradica', nome: 'Gas strut / lift-up hinge', quantidade: '2' },
    { id: 'puxador', nome: 'Profile handle', quantidade: '1' },
    { id: 'pino', nome: 'Shelf support', quantidade: '4 * nPrat', quando: 'nPrat > 0' },
  ],
  conectores: conectoresDe('aereo'),
  tipos: [
    { id: 'av80', nome: 'Glass Wall Unit 80', valores: { L: 800 } },
    { id: 'av90', nome: 'Glass Wall Unit 90', valores: { L: 900 } },
    { id: 'av120', nome: 'Glass Wall Unit 120', valores: { L: 1200 } },
  ],
  tipoPadrao: 'av90',
});
