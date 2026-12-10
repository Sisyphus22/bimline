import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado } from './salaAreasComum.ts';

/*
 * Gabinete de banheiro suspenso: base, laterais, fundo, duas portas e tampo de 25 mm com recorte central da cuba. A cota
 * de fixação (`zFixacao`) é a altura da face inferior da base. Medidas em mm.
 */

const ESP_TAMPO = '25';

const PARAMETROS = [
  comprimento('L', 'Width', 800, 350, 2400),
  comprimento('A', 'Height', 500, 250, 1000),
  comprimento('P', 'Depth', 450, 250, 850),
  comprimento('zFixacao', 'Mounting height', 450, 300, 1500),
  comprimento('cubaL', 'Basin width', 400, 200, 500, 10, 'tipo'),
  comprimento('cubaP', 'Basin depth', 300, 150, 400, 10, 'tipo'),
  chapaCorpo(),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('zBase', 'Base top height', 'zFixacao + esp'),
  derivado('hLateral', 'Inner height between base and top', `A - esp - ${ESP_TAMPO}`),
  derivado('hPorta', 'Door height', 'hLateral - 4'),
  derivado('cubaLUsada', 'Cut-out usable width', 'clamp(cubaL, 100, L - 40)'),
  derivado('cubaPUsada', 'Cut-out usable depth', 'clamp(cubaP, 100, P - 40)'),
  derivado('cubaX', 'Cut-out X position', '(L - cubaLUsada) / 2'),
  derivado('cubaY', 'Cut-out Y position', '(P - cubaPUsada) / 2'),
];

const PECAS: Peca[] = [
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'zFixacao'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hLateral'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hLateral'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zBase'], tamanho: ['L - 2 * esp', 'hLateral'], espessura: '6', material: 'mat_fundo' },
  {
    id: 'porta', nome: 'Port', papel: 'porta', eixo: 'y', repetir: '2',
    origem: ['(i - 1) * (L / 2) + 2', '-18', 'zBase + 2'],
    tamanho: ['L / 2 - 4', 'hPorta'], espessura: '18', material: 'mat_porta',
    fita: { n: 'fita_pvc', s: 'fita_pvc', l: 'fita_pvc', o: 'fita_pvc' },
  },
  {
    id: 'puxador', nome: 'Profile handle', papel: 'generica', eixo: 'y', repetir: '2',
    origem: ['i == 1 ? L / 2 - 26 : L / 2 + 14', '-30', 'zBase + hPorta - 16 - min(140, max(40, hPorta - 40))'],
    tamanho: ['12', 'min(140, max(40, hPorta - 40))'], espessura: '12', material: 'mat_metal',
  },
  {
    id: 'tampo', nome: 'Top with sink cut-out', papel: 'tampo', eixo: 'z',
    origem: ['0', '0', `zFixacao + A - ${ESP_TAMPO}`], tamanho: ['L', 'P'], espessura: ESP_TAMPO, material: 'mat_tampo',
    fita: { n: 'fita_pvc' },
    usinagens: [
      {
        id: 'cuba', tipo: 'recorte', face: 'a',
        posicao: ['cubaX', 'cubaY'],
        largura: 'cubaPUsada', comprimento: 'cubaLUsada',
        profundidade: 'passante',
      },
    ],
  },
];

export const FAMILIA_GABINETE_BANHEIRO = criarFamilia({
  id: 'fam_gabinete_banheiro',
  nome: 'Bathroom vanity',
  descricao: 'Floating bathroom cabinet with two doors and a top with a central cut-out for the basin.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(hPorta <= 900 ? 2 : hPorta <= 1600 ? 3 : hPorta <= 2200 ? 4 : 5) * 2' },
    { id: 'puxador', nome: 'Handle', quantidade: '2' },
  ],
  conectores: conectoresDe('base'),
  tipos: [
    { id: 'gab60', nome: 'Vanity 60', valores: { L: 600 } },
    { id: 'gab80', nome: 'Vanity 80', valores: { L: 800 } },
    { id: 'gab100', nome: 'Vanity 100', valores: { L: 1000 } },
  ],
  tipoPadrao: 'gab80',
});
