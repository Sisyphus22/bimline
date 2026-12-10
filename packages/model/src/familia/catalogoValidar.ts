import type { ProblemaCatalogo } from './catalogo.ts';
import { corValida, custoValido, ehObjetoSimples, idValido, numeroFinito, texto, textoNaoVazio } from './catalogoComum.ts';

/*
 * Regra de `validarCatalogo` (ficha E5-catalogo): toda a conferência do catálogo, sem nunca lançar. A lista de problemas
 * acumula em vez de parar no primeiro, para o editor mostrar tudo de uma vez.
 */

export interface LimitesCatalogo {
  readonly chapas: number;
  readonly fitas: number;
  readonly ferragens: number;
}

const UNIDADES_FERRAGEM = new Set(['un', 'par', 'jogo', 'm']);

function ondeDe(tipo: string, id: unknown, campo?: string): string {
  const base = `${tipo}:${texto(id)}`;
  return campo === undefined ? base : `${base}.${campo}`;
}

function problema(codigo: ProblemaCatalogo['codigo'], mensagem: string, onde: string): ProblemaCatalogo {
  return { codigo, mensagem, onde };
}

function validarId(bruto: Record<string, unknown>, tipo: string, vistos: Set<string>, problemas: ProblemaCatalogo[]): string | null {
  const id = bruto['id'];
  if (!idValido(id)) {
    problemas.push(problema('id_invalido', 'invalid id (use letters, digits or _, starting with a letter or _)', ondeDe(tipo, id)));
    return null;
  }
  if (vistos.has(id)) {
    problemas.push(problema('id_duplicado', `repeated id: ${id}`, ondeDe(tipo, id)));
    return null;
  }
  vistos.add(id);
  return id;
}

function validarNome(bruto: Record<string, unknown>, tipo: string, id: string, problemas: ProblemaCatalogo[]): void {
  if (!textoNaoVazio(bruto['nome'])) problemas.push(problema('valor', 'empty name', ondeDe(tipo, id, 'nome')));
}

function validarChapa(bruto: Record<string, unknown>, id: string, problemas: ProblemaCatalogo[]): void {
  validarNome(bruto, 'chapa', id, problemas);

  const espessura = bruto['espessura'];
  if (!numeroFinito(espessura) || espessura <= 0) problemas.push(problema('valor', 'invalid thickness', ondeDe('chapa', id, 'espessura')));

  const largura = bruto['largura'];
  if (!numeroFinito(largura) || largura <= 0) problemas.push(problema('valor', 'invalid width', ondeDe('chapa', id, 'largura')));

  const altura = bruto['altura'];
  if (!numeroFinito(altura) || altura <= 0) problemas.push(problema('valor', 'invalid height', ondeDe('chapa', id, 'altura')));

  const refilo = bruto['refilo'];
  if (!numeroFinito(refilo) || refilo < 0) {
    problemas.push(problema('valor', 'invalid trim', ondeDe('chapa', id, 'refilo')));
  } else if (numeroFinito(largura) && largura > 0 && numeroFinito(altura) && altura > 0 && refilo > Math.min(largura, altura) / 2) {
    problemas.push(problema('valor', 'trim larger than half the board\'s smallest dimension', ondeDe('chapa', id, 'refilo')));
  }

  if (!custoValido(bruto['custoM2'])) problemas.push(problema('valor', 'invalid cost per m2', ondeDe('chapa', id, 'custoM2')));

  const cor = bruto['cor'];
  if (cor !== undefined && !corValida(cor)) problemas.push(problema('cor', 'invalid colour (use "#rrggbb")', ondeDe('chapa', id)));
}

function validarFita(bruto: Record<string, unknown>, id: string, problemas: ProblemaCatalogo[]): void {
  validarNome(bruto, 'fita', id, problemas);

  const espessura = bruto['espessura'];
  if (!numeroFinito(espessura) || espessura <= 0) problemas.push(problema('valor', 'invalid thickness', ondeDe('fita', id, 'espessura')));

  const altura = bruto['altura'];
  if (!numeroFinito(altura) || altura <= 0) problemas.push(problema('valor', 'invalid height', ondeDe('fita', id, 'altura')));

  if (!custoValido(bruto['custoM'])) problemas.push(problema('valor', 'invalid cost per metre', ondeDe('fita', id, 'custoM')));

  const cor = bruto['cor'];
  if (cor !== undefined && !corValida(cor)) problemas.push(problema('cor', 'invalid colour (use "#rrggbb")', ondeDe('fita', id)));
}

function validarFerragem(bruto: Record<string, unknown>, id: string, problemas: ProblemaCatalogo[]): void {
  validarNome(bruto, 'ferragem', id, problemas);

  if (typeof bruto['unidade'] !== 'string' || !UNIDADES_FERRAGEM.has(bruto['unidade'])) {
    problemas.push(problema('valor', 'unit is not un, par, jogo or m', ondeDe('ferragem', id, 'unidade')));
  }

  if (!custoValido(bruto['custo'])) problemas.push(problema('valor', 'invalid cost', ondeDe('ferragem', id, 'custo')));

  validarCamposOpcionaisFerragem(bruto, id, problemas);
}

/** Dimensão positiva e finita (mm, kg). */
function positivoFinito(v: unknown): v is number {
  return numeroFinito(v) && v > 0;
}

/** Campos opcionais de ferragem (faixa de altura, carga e marcador): ausentes passam; presentes têm de ser válidos. */
function validarCamposOpcionaisFerragem(bruto: Record<string, unknown>, id: string, problemas: ProblemaCatalogo[]): void {
  const alturaMin = bruto['alturaMin'];
  const alturaMax = bruto['alturaMax'];
  if (alturaMin !== undefined && !positivoFinito(alturaMin)) {
    problemas.push(problema('valor', 'invalid minimum height (a number greater than 0, in mm)', ondeDe('ferragem', id, 'alturaMin')));
  }
  if (alturaMax !== undefined && !positivoFinito(alturaMax)) {
    problemas.push(problema('valor', 'invalid maximum height (a number greater than 0, in mm)', ondeDe('ferragem', id, 'alturaMax')));
  }
  if (positivoFinito(alturaMin) && positivoFinito(alturaMax) && alturaMin > alturaMax) {
    problemas.push(problema('valor', 'minimum height greater than the maximum', ondeDe('ferragem', id, 'alturaMax')));
  }

  const cargaKg = bruto['cargaKg'];
  if (cargaKg !== undefined && !positivoFinito(cargaKg)) {
    problemas.push(problema('valor', 'invalid load (a number greater than 0, in kg)', ondeDe('ferragem', id, 'cargaKg')));
  }

  const ilustrativo = bruto['ilustrativo'];
  if (ilustrativo !== undefined && typeof ilustrativo !== 'boolean') {
    problemas.push(problema('valor', 'illustrative must be true or false', ondeDe('ferragem', id, 'ilustrativo')));
  }

  // Campos de ferragem de móvel (E10): família, tipo, amortecedor e medidas.
  const familia = bruto['familia'];
  if (familia !== undefined && familia !== 'puxador' && familia !== 'dobradica' && familia !== 'corredica') {
    problemas.push(problema('valor', 'family is not puxador, dobradica or corredica', ondeDe('ferragem', id, 'familia')));
  }
  const tipo = bruto['tipo'];
  if (tipo !== undefined && typeof tipo !== 'string') {
    problemas.push(problema('valor', 'invalid type (text)', ondeDe('ferragem', id, 'tipo')));
  }
  const amortecedor = bruto['amortecedor'];
  if (amortecedor !== undefined && typeof amortecedor !== 'boolean') {
    problemas.push(problema('valor', 'soft-close must be true or false', ondeDe('ferragem', id, 'amortecedor')));
  }
  for (const campo of ['comprimento', 'secao', 'furos', 'saliencia'] as const) {
    const v = bruto[campo];
    if (v !== undefined && !positivoFinito(v)) {
      problemas.push(problema('valor', `${campo} invalid (a number greater than 0, in mm)`, ondeDe('ferragem', id, campo)));
    }
  }
}

type TipoItem = 'chapa' | 'fita' | 'ferragem';

function plural(tipo: TipoItem): string {
  return tipo === 'ferragem' ? 'ferragens' : `${tipo}s`;
}

function validarLista(bruta: unknown, tipo: TipoItem, limite: number, problemas: ProblemaCatalogo[]): void {
  if (!Array.isArray(bruta)) {
    problemas.push(problema('valor', `list of ${plural(tipo)} missing or invalid`, `catalogo.${plural(tipo)}`));
    return;
  }
  if (bruta.length > limite) {
    problemas.push(problema('limite', `more than ${limite} ${plural(tipo)}`, 'catalogo'));
  }

  const vistos = new Set<string>();
  for (const item of bruta) {
    const bruto = ehObjetoSimples(item) ? item : {};
    const id = validarId(bruto, tipo, vistos, problemas);
    if (id === null) continue;
    if (tipo === 'chapa') validarChapa(bruto, id, problemas);
    else if (tipo === 'fita') validarFita(bruto, id, problemas);
    else validarFerragem(bruto, id, problemas);
  }
}

/** Confere o catálogo inteiro (mesma regra de `validarCatalogo`, mas aceitando entrada hostil). Nunca lança. */
export function validarCatalogoInterno(c: unknown, limites: LimitesCatalogo): ProblemaCatalogo[] {
  const problemas: ProblemaCatalogo[] = [];
  if (!ehObjetoSimples(c)) {
    problemas.push(problema('valor', 'the catalogue is not an object', 'catalogo'));
    return problemas;
  }
  validarLista(c['chapas'], 'chapa', limites.chapas, problemas);
  validarLista(c['fitas'], 'fita', limites.fitas, problemas);
  validarLista(c['ferragens'], 'ferragem', limites.ferragens, problemas);
  return problemas;
}

/** Primeiro problema do item, para relatar por que ele foi ignorado na importação. */
export function motivoDoItem(item: unknown, tipo: TipoItem, limites: LimitesCatalogo): string | null {
  const lista =
    tipo === 'chapa'
      ? { chapas: [item], fitas: [], ferragens: [] }
      : tipo === 'fita'
        ? { chapas: [], fitas: [item], ferragens: [] }
        : { chapas: [], fitas: [], ferragens: [item] };
  const primeiro = validarCatalogoInterno(lista, limites)[0];
  return primeiro === undefined ? null : `${primeiro.mensagem} (${primeiro.onde})`;
}
