import type { Catalogo, Chapa, FerragemCatalogo, Fita } from './catalogo.ts';
import { custoValido, ehObjetoSimples, idValido, numeroFinito, textoNaoVazio, varreduraProibida } from './catalogoComum.ts';
import { motivoDoItem, type LimitesCatalogo } from './catalogoValidar.ts';

/*
 * Importação, mesclagem e conferência de itens do catálogo de marcenaria (ficha E5-catalogo). A importação é defensiva:
 * só os casos fatais do formato lançam; item ruim vira linha de `ignorados` com motivo, e o bom entra como cópia profunda.
 */

type TipoItem = 'chapa' | 'fita' | 'ferragem';

export interface IgnoradoCatalogo {
  tipo: TipoItem;
  id: string;
  motivo: string;
}

export interface OpcoesImportacaoCatalogo {
  formato: string;
  versao: number;
  limites: LimitesCatalogo;
}

interface ListaImportada<T> {
  itens: T[];
  ignorados: IgnoradoCatalogo[];
}

function conferirChapa(bruto: Record<string, unknown>): string | null {
  if (!textoNaoVazio(bruto['nome'])) return 'name missing or empty';
  if (typeof bruto['material'] !== 'string') return 'invalid material';
  if (!numeroFinito(bruto['espessura'])) return 'invalid thickness';
  if (!numeroFinito(bruto['largura'])) return 'invalid width';
  if (!numeroFinito(bruto['altura'])) return 'invalid height';
  if (typeof bruto['veio'] !== 'boolean') return 'invalid grain';
  if (!numeroFinito(bruto['refilo'])) return 'invalid trim';
  if (bruto['custoM2'] !== undefined && !numeroFinito(bruto['custoM2'])) return 'invalid cost per m2';
  if (bruto['cor'] !== undefined && typeof bruto['cor'] !== 'string') return 'invalid colour';
  return null;
}

function conferirFita(bruto: Record<string, unknown>): string | null {
  if (!textoNaoVazio(bruto['nome'])) return 'name missing or empty';
  if (!numeroFinito(bruto['espessura'])) return 'invalid thickness';
  if (!numeroFinito(bruto['altura'])) return 'invalid height';
  if (bruto['custoM'] !== undefined && !numeroFinito(bruto['custoM'])) return 'invalid cost per metre';
  if (bruto['cor'] !== undefined && typeof bruto['cor'] !== 'string') return 'invalid colour';
  return null;
}

function conferirFerragem(bruto: Record<string, unknown>): string | null {
  if (!textoNaoVazio(bruto['nome'])) return 'name missing or empty';
  if (typeof bruto['unidade'] !== 'string') return 'invalid unit';
  if (bruto['codigo'] !== undefined && typeof bruto['codigo'] !== 'string') return 'invalid code';
  if (!custoValido(bruto['custo'])) return 'invalid cost';
  return null;
}

function copiarChapa(bruto: Record<string, unknown>): Chapa {
  const chapa: Chapa = {
    id: bruto['id'] as string,
    nome: bruto['nome'] as string,
    material: bruto['material'] as string,
    espessura: bruto['espessura'] as number,
    largura: bruto['largura'] as number,
    altura: bruto['altura'] as number,
    veio: bruto['veio'] as boolean,
    refilo: bruto['refilo'] as number,
  };
  if (bruto['custoM2'] !== undefined) chapa.custoM2 = bruto['custoM2'] as number;
  if (bruto['cor'] !== undefined) chapa.cor = bruto['cor'] as string;
  return chapa;
}

function copiarFita(bruto: Record<string, unknown>): Fita {
  const fita: Fita = {
    id: bruto['id'] as string,
    nome: bruto['nome'] as string,
    espessura: bruto['espessura'] as number,
    altura: bruto['altura'] as number,
  };
  if (bruto['custoM'] !== undefined) fita.custoM = bruto['custoM'] as number;
  if (bruto['cor'] !== undefined) fita.cor = bruto['cor'] as string;
  return fita;
}

function copiarFerragem(bruto: Record<string, unknown>): FerragemCatalogo {
  const ferragem: FerragemCatalogo = {
    id: bruto['id'] as string,
    nome: bruto['nome'] as string,
    unidade: bruto['unidade'] as FerragemCatalogo['unidade'],
  };
  if (bruto['codigo'] !== undefined) ferragem.codigo = bruto['codigo'] as string;
  if (bruto['custo'] !== undefined) ferragem.custo = bruto['custo'] as number;
  // Campos opcionais: copiados como vierem; a validação posterior (motivoDoItem) é que recusa valor inválido.
  if (bruto['alturaMin'] !== undefined) ferragem.alturaMin = bruto['alturaMin'] as number;
  if (bruto['alturaMax'] !== undefined) ferragem.alturaMax = bruto['alturaMax'] as number;
  if (bruto['cargaKg'] !== undefined) ferragem.cargaKg = bruto['cargaKg'] as number;
  if (bruto['ilustrativo'] !== undefined) ferragem.ilustrativo = bruto['ilustrativo'] as boolean;
  // Ferragem de móvel (E10): família, tipo, amortecedor e medidas da forma.
  if (bruto['familia'] !== undefined) ferragem.familia = bruto['familia'] as FerragemCatalogo['familia'];
  if (bruto['tipo'] !== undefined) ferragem.tipo = bruto['tipo'] as string;
  if (bruto['amortecedor'] !== undefined) ferragem.amortecedor = bruto['amortecedor'] as boolean;
  if (bruto['comprimento'] !== undefined) ferragem.comprimento = bruto['comprimento'] as number;
  if (bruto['secao'] !== undefined) ferragem.secao = bruto['secao'] as number;
  if (bruto['furos'] !== undefined) ferragem.furos = bruto['furos'] as number;
  if (bruto['saliencia'] !== undefined) ferragem.saliencia = bruto['saliencia'] as number;
  return ferragem;
}

function importarLista<T>(
  brutos: unknown[],
  tipo: TipoItem,
  conferirCampos: (bruto: Record<string, unknown>) => string | null,
  copiar: (bruto: Record<string, unknown>) => T,
  limites: LimitesCatalogo,
): ListaImportada<T> {
  const itens: T[] = [];
  const ignorados: IgnoradoCatalogo[] = [];
  const vistos = new Set<string>();

  for (const bruto of brutos) {
    const idRelato = ehObjetoSimples(bruto) && typeof bruto['id'] === 'string' ? bruto['id'] : '(no id)';
    if (!ehObjetoSimples(bruto)) {
      ignorados.push({ tipo, id: idRelato, motivo: 'not an item' });
      continue;
    }

    const varredura = varreduraProibida(bruto);
    if (varredura === 'proibida') {
      ignorados.push({ tipo, id: idRelato, motivo: 'contains a forbidden key (__proto__, constructor or prototype)' });
      continue;
    }
    if (varredura === 'fundo') {
      ignorados.push({ tipo, id: idRelato, motivo: 'nesting too deep' });
      continue;
    }

    const id = bruto['id'];
    if (!idValido(id)) {
      ignorados.push({ tipo, id: idRelato, motivo: 'id missing or invalid' });
      continue;
    }
    if (vistos.has(id)) {
      ignorados.push({ tipo, id, motivo: `id repeated in the file: ${id}` });
      continue;
    }

    const motivoCampos = conferirCampos(bruto);
    if (motivoCampos !== null) {
      ignorados.push({ tipo, id, motivo: motivoCampos });
      continue;
    }

    const item = copiar(bruto);
    const motivo = motivoDoItem(item, tipo, limites);
    if (motivo !== null) {
      ignorados.push({ tipo, id, motivo });
      continue;
    }

    vistos.add(id);
    itens.push(structuredClone(item));
  }

  return { itens, ignorados };
}

/** Importa um arquivo `hestia-catalogo`; só lança nos casos fatais do formato. */
export function importarCatalogoInterno(
  dados: unknown,
  opcoes: OpcoesImportacaoCatalogo,
): { catalogo: Catalogo; ignorados: IgnoradoCatalogo[] } {
  if (!ehObjetoSimples(dados)) throw new Error('The file is not a Bimline catalogue.');
  if (dados['formato'] !== opcoes.formato) throw new Error('The file is not a Bimline catalogue.');

  const versao = dados['versao'];
  if (typeof versao !== 'number' || !Number.isInteger(versao) || versao < 1) {
    throw new Error('The catalogue file version is missing or invalid.');
  }
  if (versao > opcoes.versao) {
    throw new Error(
      `This file is newer than this program: format version ${versao}, and this Bimline reads up to ${opcoes.versao}. Update Bimline to import it.`,
    );
  }

  const catalogoBruto = dados['catalogo'];
  if (!ehObjetoSimples(catalogoBruto)) throw new Error('The file does not contain the catalogue.');
  const chapasBrutas = catalogoBruto['chapas'];
  const fitasBrutas = catalogoBruto['fitas'];
  const ferragensBrutas = catalogoBruto['ferragens'];
  if (!Array.isArray(chapasBrutas) || !Array.isArray(fitasBrutas) || !Array.isArray(ferragensBrutas)) {
    throw new Error('The file\'s catalogue does not have the three lists (boards, edge bands and hardware).');
  }

  const chapas = importarLista(chapasBrutas, 'chapa', conferirChapa, copiarChapa, opcoes.limites);
  const fitas = importarLista(fitasBrutas, 'fita', conferirFita, copiarFita, opcoes.limites);
  const ferragens = importarLista(ferragensBrutas, 'ferragem', conferirFerragem, copiarFerragem, opcoes.limites);

  return {
    catalogo: { chapas: chapas.itens, fitas: fitas.itens, ferragens: ferragens.itens },
    ignorados: [...chapas.ignorados, ...fitas.ignorados, ...ferragens.ignorados],
  };
}

/** Junta `extra` a `base` sem repetir id (o de `base` vence). Sempre devolve cópia profunda. */
export function mesclarCatalogoInterno(base: Catalogo, extra: Catalogo): { catalogo: Catalogo; ignorados: string[] } {
  const catalogo = structuredClone(base);
  const ignorados: string[] = [];

  const juntar = <T extends { id: string }>(destino: T[], fonte: T[]): void => {
    const vistos = new Set(destino.map((item) => item.id));
    for (const item of fonte) {
      if (vistos.has(item.id)) {
        ignorados.push(item.id);
        continue;
      }
      vistos.add(item.id);
      destino.push(structuredClone(item));
    }
  };

  juntar(catalogo.chapas, extra.chapas);
  juntar(catalogo.fitas, extra.fitas);
  juntar(catalogo.ferragens, extra.ferragens);

  return { catalogo, ignorados };
}
