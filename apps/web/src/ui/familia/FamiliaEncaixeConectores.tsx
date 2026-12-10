import { adicionarConector, editarConector, excluirConector, type Conector, type Familia, type LadoConector } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { useT } from '../../editor/i18n.ts';
import { Lista } from '../kit/index.ts';
import { CampoFormula, CampoTexto } from './FamiliaParametrosCampos.tsx';
import { LADOS_CONECTOR, ROTULO_LADO, aceitaDoTexto, conectorPadrao, escreverFolga, motivoEtiqueta, proximoIdConector, textoDeAceita } from './familiaEncaixe.ts';
import { useFamilia } from './familiaStore.ts';
import { executarPeca } from './familiaPecaAviso.ts';

/*
 * Aba Conectores do diálogo de Encaixe: tabela editável (id fixo, nome, lado, etiqueta, aceita e folga) com
 * adicionar e excluir. Toda gravação passa pelas operações de `edicaoEncaixe` num único passo de desfazer; a recusa
 * aparece junto à linha (campo inline ou faixa do diálogo) e não altera nada.
 */

type Registrar = (motivo: string | null) => boolean;
type Resultado = boolean | string;

interface PropsAbaConectores {
  familia: Familia;
  registrar: Registrar;
}

export function AbaConectores({ familia, registrar }: PropsAbaConectores): ReactElement {
  const conectores = Array.isArray(familia.conectores) ? familia.conectores : [];
  const adicionar = (): void => {
    const atual = useFamilia.getState().familia();
    const id = proximoIdConector(atual);
    registrar(executarPeca('New connector', (f) => adicionarConector(f, conectorPadrao(id))));
  };

  return (
    <>
      <div className="fam-dlg-scroll">
        <table className="fam-dlg-tabela">
          <thead>
            <tr><th>Id</th><th>Name</th><th>Side</th><th>Tag</th><th>Accepts</th><th>Gap (formula, mm)</th><th /></tr>
          </thead>
          <tbody>
            {conectores.length === 0 && (
              <tr><td colSpan={7} className="fam-hint">No connectors: the module only uses its box. Use “+ Connector”.</td></tr>
            )}
            {conectores.map((c) => <LinhaConector key={c.id} conector={c} registrar={registrar} />)}
          </tbody>
        </table>
      </div>
      <div className="fam-enca-acoes"><button className="fam-bt" onClick={adicionar}>+ Connector</button></div>
      <div className="fam-hint">The tag is the module's role in the joint (base, wall unit, top…); “accepts” lists, comma-separated, the tags on the other side that fit here — empty accepts any. Gap is a formula in mm (empty removes it).</div>
    </>
  );
}

interface PropsLinhaConector {
  conector: Conector;
  registrar: Registrar;
}

function LinhaConector({ conector, registrar }: PropsLinhaConector): ReactElement {
  const { t } = useT();
  const [erroFolga, setErroFolga] = useState<string | null>(null);

  const gravar = (rotulo: string, patch: Partial<Omit<Conector, 'id'>>): Resultado => {
    const motivo = executarPeca(rotulo, (f) => editarConector(f, conector.id, patch));
    registrar(motivo);
    return motivo ?? true;
  };

  const gravarNome = (texto: string): Resultado => {
    const nome = texto.trim();
    if (nome === '') return 'The connector name cannot be empty';
    if (nome === conector.nome) return true;
    return gravar('Rename connector', { nome });
  };

  const gravarEtiqueta = (texto: string): Resultado => {
    const motivo = motivoEtiqueta(texto);
    if (motivo !== null) return motivo;
    const etiqueta = texto.trim();
    if (etiqueta === conector.etiqueta) return true;
    return gravar(`Edit tag of ${conector.id}`, { etiqueta });
  };

  const gravarAceita = (texto: string): Resultado => {
    const aceita = aceitaDoTexto(texto);
    if (aceita.join(',') === (conector.aceita ?? []).join(',')) return true;
    return gravar(`Edit accepts of ${conector.id}`, { aceita });
  };

  const gravarFolga = (texto: string): boolean => {
    const motivo = executarPeca(`Edit gap of ${conector.id}`, (f) => escreverFolga(f, conector.id, texto));
    registrar(motivo);
    setErroFolga(motivo);
    return motivo === null;
  };

  const excluir = (): void => {
    registrar(executarPeca('Delete connector', (f) => excluirConector(f, conector.id)));
  };

  return (
    <tr>
      <td className="fam-enca-id">{conector.id}</td>
      <td className="fam-dlg-nome"><CampoTexto valor={conector.nome} ariaLabel={`Name of ${conector.id}`} aoGravar={gravarNome} /></td>
      <td>
        <Lista
          value={conector.lado}
          ariaLabel={t('fam_ui_lado_de', { id: conector.id })}
          opcoes={LADOS_CONECTOR.map((l) => ({ valor: l, rotulo: ROTULO_LADO[l] }))}
          onChange={(v) => { gravar(`Edit side of ${conector.id}`, { lado: v as LadoConector }); }}
        />
      </td>
      <td><CampoTexto valor={conector.etiqueta} ariaLabel={`Tag of ${conector.id}`} aoGravar={gravarEtiqueta} classe="fam-enca-etiqueta" /></td>
      <td><CampoTexto valor={textoDeAceita(conector.aceita)} ariaLabel={`Accepts of ${conector.id}`} titulo="Comma-separated tags; empty = any" aoGravar={gravarAceita} classe="fam-enca-aceita" /></td>
      <td>
        <CampoFormula
          valor={conector.folga ?? ''}
          ariaLabel={`Gap of ${conector.id}`}
          desabilitado={false}
          titulo="Formula in mm; empty removes the gap"
          aoGravar={gravarFolga}
        />
        {erroFolga !== null && <div className="fam-campo-erro" role="alert">{erroFolga}</div>}
      </td>
      <td><button className="fam-bt fam-dlg-excluir" onClick={excluir}>Delete</button></td>
    </tr>
  );
}
