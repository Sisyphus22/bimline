import { compilar, type FaceUsinagem, type Usinagem } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { useT } from '../../editor/i18n.ts';
import { Alternar, Lista } from '../kit/index.ts';
import {
  ROTULO_FACE,
  ROTULO_TIPO_USINAGEM,
  TIPOS_USINAGEM,
  ehBorda,
  facesDisponiveis,
  rotulosDaFace,
  type TipoUsinagem,
} from './familiaUsinagem.ts';
import './familiaCatalogo.css';

/** Editor inline de uma usinagem: id, tipo, face, posição, medidas, profundidade, quantidade e condição. */

interface Props {
  inicial: Usinagem;
  /** Devolve o motivo da recusa (o editor continua aberto) ou `null` quando salvou. */
  aoSalvar: (usinagem: Usinagem) => string | null;
  aoCancelar: () => void;
}

interface PropsFormula {
  id: string;
  valor: string;
  aoMudar: (texto: string) => void;
  ariaLabel: string;
  obrigatoria?: boolean;
}

function CampoFormulaUsinagem({ id, valor, aoMudar, ariaLabel, obrigatoria = false }: PropsFormula): ReactElement {
  const compilada = valor.trim() === '' ? null : compilar(valor);
  const erro = compilada !== null && 'erro' in compilada ? compilada.erro.message : undefined;
  const vazio = obrigatoria && valor.trim() === '';
  return (
    <div className="fam-usin-formula">
      <input
        id={id}
        className={`fam-f mono${erro !== undefined || vazio ? ' bad' : ''}`}
        value={valor}
        aria-label={ariaLabel}
        aria-invalid={erro !== undefined || vazio ? true : undefined}
        onChange={(e) => aoMudar(e.target.value)}
      />
      {erro !== undefined && <div className="fam-usin-erro">{erro}</div>}
      {erro === undefined && vazio && <div className="fam-usin-erro">Enter a formula.</div>}
    </div>
  );
}

export function FamiliaUsinagemEditor({ inicial, aoSalvar, aoCancelar }: Props): ReactElement {
  const { t } = useT();
  const [u, setU] = useState<Usinagem>(() => structuredClone(inicial));
  const [erro, setErro] = useState<string | null>(null);
  const [rotuloU, rotuloV] = rotulosDaFace(u.tipo, u.face);
  const passante = u.profundidade === 'passante';
  const profundidade = passante ? '' : u.profundidade;
  const tipoTravado = ehBorda(u.face);

  const trocar = (patch: Partial<Usinagem>): void => {
    setErro(null);
    setU((atual) => ({ ...atual, ...patch }));
  };

  const mudarPosicao = (indice: 0 | 1, valor: string): void => {
    setErro(null);
    setU((atual) => {
      const posicao: [string, string] = [atual.posicao[0] ?? '', atual.posicao[1] ?? ''];
      posicao[indice] = valor;
      return { ...atual, posicao };
    });
  };

  const salvar = (): void => {
    const motivo = aoSalvar(u);
    setErro(motivo);
  };

  const trocarTipo = (tipo: TipoUsinagem): void => {
    setErro(null);
    setU((atual) => {
      if (tipo === 'furo') {
        return { ...atual, tipo, diametro: atual.diametro ?? '8', largura: undefined, comprimento: undefined };
      }
      const face: FaceUsinagem = ehBorda(atual.face) ? 'a' : atual.face;
      return { ...atual, tipo, face, largura: atual.largura ?? '50', comprimento: atual.comprimento ?? '20', diametro: undefined };
    });
  };

  const trocarFace = (face: FaceUsinagem): void => {
    setErro(null);
    setU((atual) => {
      if (ehBorda(face)) {
        return { ...atual, face, tipo: 'furo', diametro: atual.diametro ?? '8', largura: undefined, comprimento: undefined };
      }
      return { ...atual, face };
    });
  };

  const alternarPassante = (valor: boolean): void => {
    setErro(null);
    setU((atual) => ({
      ...atual,
      profundidade: valor ? 'passante' : (atual.profundidade === 'passante' ? '10' : atual.profundidade),
    }));
  };

  return (
    <div className="fam-usin-editor" role="dialog" aria-label={t('fam_ui_editar_usinagem')}>
      <div className="fam-usin-editor-titulo">Machining</div>
      <div className="fam-row"><label htmlFor="usin-id">Id</label>
        <input id="usin-id" className="fam-f mono" value={u.id} onChange={(e) => trocar({ id: e.target.value })} />
      </div>
      <div className="fam-row"><label htmlFor="usin-tipo">Type</label>
        <span title={tipoTravado ? 'Only a hole fits on an edge' : undefined}>
          <Lista
            id="usin-tipo"
            value={u.tipo}
            disabled={tipoTravado}
            opcoes={TIPOS_USINAGEM.map((t) => ({ valor: t, rotulo: ROTULO_TIPO_USINAGEM[t] }))}
            onChange={(v) => trocarTipo(v as TipoUsinagem)}
          />
        </span>
      </div>
      <div className="fam-row"><label htmlFor="usin-face">Face</label>
        <Lista id="usin-face" value={u.face} opcoes={facesDisponiveis(u.tipo).map((f) => ({ valor: f, rotulo: ROTULO_FACE[f] }))} onChange={(v) => trocarFace(v as FaceUsinagem)} />
      </div>
      <div className="fam-row"><label htmlFor="usin-u">{rotuloU}</label>
        <CampoFormulaUsinagem id="usin-u" valor={u.posicao[0] ?? ''} aoMudar={(texto) => mudarPosicao(0, texto)} ariaLabel={`${rotuloU} of the machining`} obrigatoria />
      </div>
      <div className="fam-row"><label htmlFor="usin-v">{rotuloV}</label>
        <CampoFormulaUsinagem id="usin-v" valor={u.posicao[1] ?? ''} aoMudar={(texto) => mudarPosicao(1, texto)} ariaLabel={`${rotuloV} of the machining`} obrigatoria />
      </div>
      {u.tipo === 'furo' ? (
        <div className="fam-row"><label htmlFor="usin-diametro">Diameter</label>
          <CampoFormulaUsinagem id="usin-diametro" valor={u.diametro ?? ''} aoMudar={(texto) => trocar({ diametro: texto })} ariaLabel="Hole diameter" obrigatoria />
        </div>
      ) : (
        <>
          <div className="fam-row"><label htmlFor="usin-largura">Width</label>
            <CampoFormulaUsinagem id="usin-largura" valor={u.largura ?? ''} aoMudar={(texto) => trocar({ largura: texto })} ariaLabel="Slot or cut-out width" obrigatoria />
          </div>
          <div className="fam-row"><label htmlFor="usin-comprimento">Length</label>
            <CampoFormulaUsinagem id="usin-comprimento" valor={u.comprimento ?? ''} aoMudar={(texto) => trocar({ comprimento: texto })} ariaLabel="Slot or cut-out length" obrigatoria />
          </div>
        </>
      )}
      <div className="fam-row"><label htmlFor="usin-prof">Depth</label>
        <div>
          <span className="fam-usin-passante">
            <Alternar checked={passante} onChange={(v) => alternarPassante(v)}>Through</Alternar>
          </span>
          {!passante && (
            <CampoFormulaUsinagem id="usin-prof" valor={profundidade} aoMudar={(texto) => trocar({ profundidade: texto })} ariaLabel="Machining depth" obrigatoria />
          )}
        </div>
      </div>
      <div className="fam-row"><label htmlFor="usin-quantidade">Quantity</label>
        <CampoFormulaUsinagem id="usin-quantidade" valor={u.quantidade ?? ''} aoMudar={(texto) => trocar({ quantidade: texto.trim() === '' ? undefined : texto })} ariaLabel="Number of machinings" />
      </div>
      <div className="fam-hint">Optional; in the quantity, <code>i</code> e <code>n</code> are available.</div>
      <div className="fam-row"><label htmlFor="usin-quando">Exists if</label>
        <CampoFormulaUsinagem id="usin-quando" valor={u.quando ?? ''} aoMudar={(texto) => trocar({ quando: texto.trim() === '' ? undefined : texto })} ariaLabel="Machining existence condition" />
      </div>
      <div className="fam-usin-acoes-editor">
        <button className="fam-bt pri" onClick={salvar}>Save</button>
        <button className="fam-bt" onClick={aoCancelar}>Cancelar</button>
      </div>
      {erro !== null && <div className="fam-usin-erro" role="alert">{erro}</div>}
      <div className="fam-hint">An edge only accepts holes. Each saved change becomes an undo step.</div>
    </div>
  );
}
