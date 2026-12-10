import { opcoesDeChapa, type Parametro } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { useT } from '../../editor/i18n.ts';
import { Alternar, Dica } from '../kit/index.ts';
import { CampoNumero, CampoTexto } from './FamiliaParametrosCampos.tsx';
import { useFamilia } from './familiaStore.ts';
import { adicionarOpcao, alterarOpcao, removerOpcao } from './familiaDialogos.ts';
import './familiaCatalogo.css';

/** Lista editável de opções de um parâmetro enum/chapa, aberta dentro do diálogo de Parâmetros. */

interface PropsFamiliaOpcoes {
  param: Parametro;
  registrar: (motivo: string | null) => boolean;
}

export function FamiliaOpcoes({ param, registrar }: PropsFamiliaOpcoes): ReactElement {
  const { t } = useT();
  const executar = useFamilia((s) => s.executar);
  const catalogo = useFamilia((s) => s.catalogo);
  const [listaAberta, setListaAberta] = useState(false);
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [mensagemLocal, setMensagemLocal] = useState<string | null>(null);
  const chapa = param.tipo === 'chapa';
  const opcoes = param.opcoes ?? [];
  const alterar = (indice: number, campo: 'valor' | 'rotulo' | 'esp', texto: string): boolean =>
    registrar(executar(`Edit options of ${param.id}`, (f) => alterarOpcao(f, param.id, indice, campo, texto)));
  const adicionar = (): void => {
    registrar(executar(`Add option to ${param.id}`, (f) => adicionarOpcao(f, param.id)));
  };
  const remover = (indice: number): void => {
    registrar(executar(`Remove option from ${param.id}`, (f) => removerOpcao(f, param.id, indice)));
  };
  const abrirCatalogo = (): void => {
    const atuais = new Set(opcoes.map((o) => String(o.valor)));
    setEscolhidas(catalogo.chapas.filter((c) => atuais.has(c.id)).map((c) => c.id));
    setMensagemLocal(null);
    setListaAberta(true);
  };
  const alternarChapa = (id: string): void => {
    setEscolhidas((atuais) => (atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id]));
  };
  const confirmarCatalogo = (): void => {
    const ordemDoCatalogo = catalogo.chapas.map((c) => c.id).filter((id) => escolhidas.includes(id));
    if (!ordemDoCatalogo.includes(String(param.padrao))) {
      setMensagemLocal('Keep the parameter\'s default board among the chosen ones.');
      return;
    }
    const novas = opcoesDeChapa(catalogo, ordemDoCatalogo);
    const motivo = executar(`Replace options of ${param.id}`, (f) => {
      const alvo = f.parametros.find((p) => p?.id === param.id);
      if (alvo === undefined) return `parameter “${param.id}” does not exist`;
      alvo.opcoes = novas;
      return null;
    });
    if (registrar(motivo)) {
      setListaAberta(false);
      setMensagemLocal(null);
    }
  };
  return (
    <div className="fam-dlg-opcoes">
      <div className={`fam-dlg-opcoes-cab${chapa ? '' : ' sem-esp'}`}>
        <span>Value</span><span>Label</span>{chapa && <span>thk (mm)</span>}<span />
      </div>
      {opcoes.length === 0 && <div className="fam-hint">No options: add the first one.</div>}
      {opcoes.map((o, i) => (
        <div key={i} className={`fam-dlg-opcoes-linha${chapa ? '' : ' sem-esp'}`}>
          <CampoTexto
            valor={String(o.valor)}
            ariaLabel={`Option value ${i + 1} de ${param.id}`}
            aoGravar={(texto) => alterar(i, 'valor', texto)}
          />
          <CampoTexto
            valor={o.rotulo ?? ''}
            ariaLabel={`Option label ${i + 1} de ${param.id}`}
            aoGravar={(texto) => alterar(i, 'rotulo', texto)}
          />
          {chapa && (
            <CampoNumero
              valor={o.esp}
              ariaLabel={`Option thickness ${i + 1} de ${param.id}`}
              aoGravar={(n) => n !== undefined && alterar(i, 'esp', String(n))}
            />
          )}
          <button
            className="fam-bt fam-dlg-excluir"
            title={o.valor === param.padrao ? 'The default option cannot be removed' : 'Remove option'}
            disabled={o.valor === param.padrao}
            onClick={() => remover(i)}
          >
            Remove
          </button>
        </div>
      ))}
      <div className="fam-dlg-opcoes-acoes">
        <button className="fam-bt" onClick={adicionar}>+ Option</button>
        {chapa && <button className="fam-bt" onClick={abrirCatalogo}>From catalogue…</button>}
      </div>
      {chapa && listaAberta && (
        <div className="fam-cat-escolha">
          <div className="fam-cat-escolha-lista">
            {catalogo.chapas.length === 0 && <Dica>{t('fam_ui_catalogo_sem_chapas')}</Dica>}
            {catalogo.chapas.map((c) => (
              <div key={c.id} className="fam-cat-escolha-item">
                <Alternar checked={escolhidas.includes(c.id)} onChange={() => alternarChapa(c.id)}>
                  <span>{c.nome}</span>
                  <span className="fam-mut">{c.id}</span>
                </Alternar>
              </div>
            ))}
          </div>
          {mensagemLocal !== null && <div className="fam-cat-erro" role="alert">{mensagemLocal}</div>}
          <div className="fam-dlg-opcoes-acoes">
            <button className="fam-bt pri" onClick={confirmarCatalogo}>Use chosen</button>
            <button className="fam-bt" onClick={() => { setListaAberta(false); setMensagemLocal(null); }}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
