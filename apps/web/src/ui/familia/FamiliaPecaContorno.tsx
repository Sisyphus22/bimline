import type { Peca } from '@hestia/model';
import { useEffect, useState, type ReactElement } from 'react';
import {
  adicionarPonto,
  contornoDePontos,
  moverPonto,
  pontosDoContorno,
  removerPonto,
  validarContorno,
  type PontoContorno,
} from './familiaContorno.ts';
import { executarPeca } from './familiaPecaAviso.ts';
import './familiaPecaExtras.css';

/**
 * Editor do contorno poligonal da peça: vértices em fórmulas (x, y), inclusão, remoção e reordenação. O contorno só é
 * gravado com pelo menos 3 vértices e fórmulas que compilam; "Remover contorno" volta ao retângulo. Cada ação desfaz.
 */

export function FamiliaPecaContorno({ peca }: { peca: Peca }): ReactElement {
  const [pontos, setPontos] = useState<PontoContorno[]>(() => pontosDoContorno(peca.contorno));
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    setPontos(pontosDoContorno(peca.contorno));
    setErro(null);
  }, [peca]);

  const editar = (indice: number, eixo: 0 | 1, valor: string): void => {
    setPontos((atuais) => atuais.map((ponto, i): PontoContorno => {
      if (i !== indice) return ponto;
      return eixo === 0 ? [valor, ponto[1]] : [ponto[0], valor];
    }));
  };

  const aplicar = (): void => {
    const motivo = validarContorno(pontos);
    if (motivo !== null) {
      setErro(motivo);
      return;
    }
    const recusa = executarPeca('Set outline', (f) => {
      const alvo = f.pecas.find((x) => x.id === peca.id);
      if (alvo === undefined) return `part “${peca.id}” does not exist`;
      alvo.contorno = contornoDePontos(pontos);
      return null;
    });
    setErro(recusa);
  };

  const remover = (): void => {
    const recusa = executarPeca('Remove outline', (f) => {
      const alvo = f.pecas.find((x) => x.id === peca.id);
      if (alvo === undefined) return `part “${peca.id}” does not exist`;
      delete alvo.contorno;
      return null;
    });
    if (recusa === null) {
      setPontos([]);
      setErro(null);
    } else {
      setErro(recusa);
    }
  };

  const poligonal = peca.contorno?.tipo === 'poligono';

  return (
    <div className="fam-contorno">
      <div className="fam-hint">
        {poligonal ? 'Polygon outline saved. Edit the vertices and apply.' : 'No polygon outline: the part uses the rectangle.'}
      </div>
      {pontos.map((ponto, indice) => (
        <div className="fam-row fam-contorno-vertice" key={indice}>
          <span className="fam-contorno-indice">{indice + 1}</span>
          <input
            className="fam-f mono"
            aria-label={`Vertex ${indice + 1} x`}
            value={ponto[0]}
            onChange={(e) => editar(indice, 0, e.target.value)}
          />
          <input
            className="fam-f mono"
            aria-label={`Vertex ${indice + 1} y`}
            value={ponto[1]}
            onChange={(e) => editar(indice, 1, e.target.value)}
          />
          <button type="button" className="fam-bt fam-contorno-bt" title="Move vertex up" aria-label={`Move vertex up ${indice + 1}`} disabled={indice === 0} onClick={() => setPontos((atuais) => moverPonto(atuais, indice, -1))}>↑</button>
          <button type="button" className="fam-bt fam-contorno-bt" title="Move vertex down" aria-label={`Move vertex down ${indice + 1}`} disabled={indice === pontos.length - 1} onClick={() => setPontos((atuais) => moverPonto(atuais, indice, 1))}>↓</button>
          <button type="button" className="fam-bt fam-contorno-bt" title="Remove vertex" aria-label={`Remove vertex ${indice + 1}`} onClick={() => setPontos((atuais) => removerPonto(atuais, indice))}>✕</button>
        </div>
      ))}
      <div className="fam-contorno-acoes">
        <button type="button" className="fam-bt" onClick={() => setPontos((atuais) => adicionarPonto(atuais))}>Add vertex</button>
        <button type="button" className="fam-bt pri" onClick={aplicar} disabled={pontos.length === 0}>Apply outline</button>
        <button type="button" className="fam-bt" onClick={remover} disabled={!poligonal && pontos.length === 0}>Remove outline</button>
      </div>
      <div className="fam-hint">Vertices as (x, y) on the board plane, as formulas (e.g. 0, L, A / 2). At least 3.</div>
      {erro !== null && <div className="fam-msg erro" role="alert">{erro}</div>}
    </div>
  );
}
