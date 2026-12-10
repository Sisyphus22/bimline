import type { Familia, OpcaoParametro, TipoParametro } from './tipos.ts';
import { comoArray, criarProblema, ehObjeto, texto } from './validarComum.ts';
import { valorCompativel } from './validarValores.ts';
import type { Problema } from './validar.ts';

/*
 * Regra 5 da ficha E1-validar: coerência de tipo e de faixa dos parâmetros, além do eixo/papel das peças. Códigos:
 * `tipo` para tipo/escopo/opções e `faixa` para min/max/passo/padrão fora da faixa.
 */

const TIPOS: readonly string[] = ['comprimento', 'numero', 'inteiro', 'booleano', 'texto', 'enum', 'chapa', 'material'];
const ESCOPOS: readonly string[] = ['tipo', 'instancia'];
const COM_FORMULA: readonly string[] = ['comprimento', 'numero', 'inteiro', 'booleano'];
const EIXOS: readonly string[] = ['x', 'y', 'z'];
const PAPEIS: readonly string[] = [
  'lateral', 'base', 'topo', 'travessa', 'prateleira', 'divisoria', 'fundo', 'porta', 'frente_gaveta',
  'tampo', 'rodape', 'painel', 'bloco', 'generica',
];

export function validarParametros(f: Familia): Problema[] {
  const out: Problema[] = [];

  for (const item of comoArray<unknown>(f.parametros)) {
    if (!ehObjeto(item)) {
      out.push(criarProblema('tipo', 'the parameter is not an object', 'parametro:?'));
      continue;
    }
    conferirParametro(item, `parametro:${texto(item.id)}`, out);
  }

  for (const item of comoArray<unknown>(f.pecas)) {
    if (!ehObjeto(item)) {
      out.push(criarProblema('tipo', 'the part is not an object', 'peca:?'));
      continue;
    }
    const base = `peca:${texto(item.id)}`;
    if (typeof item.eixo !== 'string' || !EIXOS.includes(item.eixo)) {
      out.push(criarProblema('tipo', `axis not x/y/z: “${texto(item.eixo)}”`, `${base}.eixo`));
    }
    if (typeof item.papel !== 'string' || !PAPEIS.includes(item.papel)) {
      out.push(criarProblema('tipo', `unknown part role: “${texto(item.papel)}”`, `${base}.papel`));
    }
  }

  return out;
}

function conferirParametro(p: Record<string, unknown>, base: string, out: Problema[]): void {
  const tipo = typeof p.tipo === 'string' ? p.tipo : undefined;
  const escopo = typeof p.escopo === 'string' ? p.escopo : undefined;
  const opcoes = Array.isArray(p.opcoes) ? (p.opcoes as OpcaoParametro[]) : undefined;

  if (tipo === undefined || !TIPOS.includes(tipo)) {
    out.push(criarProblema('tipo', `unknown parameter type: “${texto(p.tipo)}”`, base));
  }
  if (escopo === undefined || !ESCOPOS.includes(escopo)) {
    out.push(criarProblema('tipo', `unknown parameter scope: “${texto(p.escopo)}”`, base));
  }

  if (p.formula !== undefined) {
    if (escopo !== 'tipo') {
      out.push(criarProblema('tipo', 'a parameter with a formula must have “type” scope', base));
    }
    if (tipo === undefined || !COM_FORMULA.includes(tipo)) {
      out.push(criarProblema('tipo', `a parameter with a formula cannot be of type “${texto(p.tipo)}”`, base));
    }
  }

  if (tipo === 'enum' || tipo === 'chapa') {
    if (!opcoes || opcoes.length === 0) {
      out.push(criarProblema('tipo', `parameter of type “${tipo}” needs non-empty options`, base));
    } else {
      if (!valorCompativel(tipo, p.padrao, opcoes)) {
        out.push(criarProblema('tipo', `the default “${texto(p.padrao)}” is not among the options`, base));
      }
      if (tipo === 'chapa') {
        opcoes.forEach((o) => {
          const esp = ehObjeto(o) ? o.esp : undefined;
          if (typeof esp !== 'number' || !Number.isFinite(esp) || esp <= 0) {
            out.push(criarProblema('tipo', `the option “${texto(ehObjeto(o) ? o.valor : undefined)}” of a board needs thickness > 0`, base));
          }
        });
      }
    }
  } else if (tipo !== undefined && TIPOS.includes(tipo)) {
    if (!valorCompativel(tipo as TipoParametro, p.padrao, opcoes)) {
      out.push(criarProblema('tipo', `the default does not match the type “${tipo}”`, base));
    }
  }

  conferirFaixas(p, base, out);
}

function conferirFaixas(p: Record<string, unknown>, base: string, out: Problema[]): void {
  const min = p.min;
  const max = p.max;
  const passo = p.passo;
  const minNum = typeof min === 'number' && Number.isFinite(min) ? min : undefined;
  const maxNum = typeof max === 'number' && Number.isFinite(max) ? max : undefined;

  if (min !== undefined && minNum === undefined) {
    out.push(criarProblema('faixa', `min must be a finite number (received “${texto(min)}”)`, base));
  }
  if (max !== undefined && maxNum === undefined) {
    out.push(criarProblema('faixa', `max must be a finite number (received “${texto(max)}”)`, base));
  }
  if (minNum !== undefined && maxNum !== undefined && minNum > maxNum) {
    out.push(criarProblema('faixa', `min (${minNum}) is greater than max (${maxNum})`, base));
  }
  if (passo !== undefined && (typeof passo !== 'number' || !Number.isFinite(passo) || passo <= 0)) {
    out.push(criarProblema('faixa', `step must be a finite number greater than zero (received “${texto(passo)}”)`, base));
  }

  if (typeof p.padrao === 'number' && Number.isFinite(p.padrao)) {
    if (minNum !== undefined && p.padrao < minNum) {
      out.push(criarProblema('faixa', `the default (${p.padrao}) is below the minimum (${minNum})`, base));
    }
    if (maxNum !== undefined && p.padrao > maxNum) {
      out.push(criarProblema('faixa', `the default (${p.padrao}) is above the maximum (${maxNum})`, base));
    }
  }
}
