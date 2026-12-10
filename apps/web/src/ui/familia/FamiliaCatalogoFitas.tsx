import type { Catalogo } from '@hestia/model';
import type { ReactElement } from 'react';
import { CampoNumero, CampoTexto } from './FamiliaParametrosCampos.tsx';
import { adicionarFita, editarFitaEm, removerFitaEm, type CampoFita } from './familiaCatalogo.ts';

/** Aba Fitas do catálogo: tabela editável com espessura, altura e custo por metro. */

interface Props {
  catalogo: Catalogo;
  aoMudar: (c: Catalogo) => void;
}

export function FamiliaCatalogoFitas({ catalogo, aoMudar }: Props): ReactElement {
  const gravarTexto = (indice: number, campo: CampoFita) => (texto: string): boolean | string => {
    const r = editarFitaEm(catalogo, indice, campo, texto);
    if (!r.ok) return r.motivo;
    aoMudar(r.catalogo);
    return true;
  };

  const gravarNumero = (indice: number, campo: CampoFita) => (n: number | undefined): boolean | string => {
    if (n === undefined) return 'Enter a value.';
    const r = editarFitaEm(catalogo, indice, campo, String(n));
    if (!r.ok) return r.motivo;
    aoMudar(r.catalogo);
    return true;
  };

  const gravarCusto = (indice: number) => (n: number | undefined): boolean | string => {
    const r = editarFitaEm(catalogo, indice, 'custoM', n === undefined ? '' : String(n));
    if (!r.ok) return r.motivo;
    aoMudar(r.catalogo);
    return true;
  };

  return (
    <>
      <div className="fam-cat-scroll">
        <table className="fam-cat-tabela">
          <thead>
            <tr>
              <th>Id</th><th>Name</th><th className="num">Thickness (mm)</th>
              <th className="num">Height (mm)</th><th className="num">Custo/m</th><th />
            </tr>
          </thead>
          <tbody>
            {catalogo.fitas.length === 0 && (
              <tr><td colSpan={6} className="fam-hint">No edge band. Use “New edge band”.</td></tr>
            )}
            {catalogo.fitas.map((f, i) => (
              <tr key={i}>
                <td><CampoTexto valor={f.id} ariaLabel={`Edge band id ${i + 1}`} aoGravar={gravarTexto(i, 'id')} classe="mono" /></td>
                <td><CampoTexto valor={f.nome} ariaLabel={`Edge band name ${i + 1}`} aoGravar={gravarTexto(i, 'nome')} /></td>
                <td className="num"><CampoNumero valor={f.espessura} ariaLabel={`Edge band thickness ${i + 1}`} aoGravar={gravarNumero(i, 'espessura')} /></td>
                <td className="num"><CampoNumero valor={f.altura} ariaLabel={`Edge band height ${i + 1}`} aoGravar={gravarNumero(i, 'altura')} /></td>
                <td className="num"><CampoNumero valor={f.custoM} ariaLabel={`Edge band cost per metre ${i + 1}`} aoGravar={gravarCusto(i)} /></td>
                <td><button className="fam-bt fam-dlg-excluir" onClick={() => aoMudar(removerFitaEm(catalogo, i))}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="fam-cat-acoes">
        <button className="fam-bt" onClick={() => aoMudar(adicionarFita(catalogo))}>New edge band</button>
      </div>
    </>
  );
}
