import { duplicarPeca, espelharPecaEmX, moverPecaNaLista, type Familia } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { Icon } from '../Icon.tsx';
import { idAdicionado, idsDePecas } from './familiaPeca.ts';
import { excluirPecaDoEditor } from './familiaExclusao.ts';
import { executarPeca } from './familiaPecaAviso.ts';
import { useFamilia } from './familiaStore.ts';
import { FamiliaNovaPeca } from './FamiliaNovaPeca.tsx';

/*
 * Barra de ações da lista de peças. Duplicar, espelhar e criar selecionam a peça nova comparando os ids antes e depois;
 * excluir apaga direto (a mesma ação da tecla Delete) e a faixa de desfazer oferece o Ctrl+Z.
 */

interface Props {
  rotulo: string;
  icone: string;
  dica: string;
  desabilitado?: boolean;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function Botao({ rotulo, icone, dica, desabilitado = false, onClick }: Props): ReactElement {
  return (
    <button
      type="button"
      className="fam-peca-btn"
      title={dica}
      aria-label={rotulo}
      disabled={desabilitado}
      onClick={onClick}
    >
      <Icon name={icone} size={14} />
    </button>
  );
}

export function FamiliaPecaAcoes(): ReactElement {
  const familia = useFamilia((s) => s.historico.atual);
  const sel = useFamilia((s) => s.sel);
  const [ancoraNova, setAncoraNova] = useState<DOMRect | null>(null);
  const peca = sel === null ? undefined : familia.pecas.find((p) => p.id === sel);
  const semSelecao = peca === undefined;

  const comSelecao = (rotulo: string, acao: (f: Familia, id: string) => string | null): void => {
    if (sel === null) return;
    const antes = idsDePecas(familia);
    const motivo = executarPeca(rotulo, (f) => acao(f, sel));
    if (motivo !== null) return;
    const novo = idAdicionado(antes, idsDePecas(useFamilia.getState().familia()));
    if (novo !== null) useFamilia.getState().selecionarPeca(novo);
  };

  return (
    <div className="fam-peca-acoes">
      <Botao
        rotulo="New part"
        icone="plus"
        dica="Create a part"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setAncoraNova((atual) => (atual === null ? rect : null));
        }}
      />
      <Botao rotulo="Duplicate" icone="copy" dica="Duplicate the selected part (Ctrl+D)" desabilitado={semSelecao} onClick={() => comSelecao('Duplicate part', duplicarPeca)} />
      <Botao rotulo="Delete" icone="trash" dica="Delete the selected part (Delete); Ctrl+Z undoes" desabilitado={semSelecao} onClick={() => { if (sel !== null) excluirPecaDoEditor(sel); }} />
      <Botao rotulo="Up" icone="up" dica="Move up the list" desabilitado={semSelecao} onClick={() => comSelecao('Move part up', (f, id) => moverPecaNaLista(f, id, -1))} />
      <Botao rotulo="Down" icone="down" dica="Move down the list" desabilitado={semSelecao} onClick={() => comSelecao('Move part down', (f, id) => moverPecaNaLista(f, id, 1))} />
      <Botao rotulo="Mirror in X" icone="mirror" dica="Mirror about the family centre" desabilitado={semSelecao} onClick={() => comSelecao('Mirror part in X', espelharPecaEmX)} />
      {ancoraNova !== null && <FamiliaNovaPeca ancora={ancoraNova} onFechar={() => setAncoraNova(null)} />}
    </div>
  );
}
