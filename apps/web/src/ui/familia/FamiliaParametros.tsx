import {
  LIMITES,
  PARAMETROS_PADRAO,
  adicionarParametro,
  excluirParametro,
  renomearParametro,
  usosDoNome,
  type Escopo,
  type Familia,
  type Parametro,
  type TipoParametro,
  type Valor,
} from '@hestia/model';
import { Fragment, useState, type ReactElement } from 'react';
import { useT } from '../../editor/i18n.ts';
import { Botao, Lista } from '../kit/index.ts';
import { agruparParametros } from './acoes.ts';
import { Janela } from './FamiliaJanela.tsx';
import { FamiliaOpcoes } from './FamiliaOpcoes.tsx';
import { CampoFormula, CampoNumero, CampoPadrao, CampoTexto } from './FamiliaParametrosCampos.tsx';
import { ROTULO_ESCOPO, ROTULO_TIPO, TIPOS_PARAMETRO, aceitaFormula, parametroNovo, temFaixa, temOpcoes } from './familiaDialogos.ts';
import { useFamilia, useResolucao } from './familiaStore.ts';
import './familiaDialogos.css';

/** Diálogo de Parâmetros: tabela editável, agrupada por `grupo`, com opções, fórmula e usos. */

const COLUNAS = 12;

interface NovoParametro {
  id: string;
  nome: string;
  tipo: TipoParametro;
  escopo: Escopo;
}

const novoVazio = (): NovoParametro => ({ id: '', nome: '', tipo: 'comprimento', escopo: 'tipo' });

type Registrar = (motivo: string | null) => boolean;

export function DialogoParametros(): ReactElement {
  const { t } = useT();
  const familia = useFamilia((s) => s.historico.atual);
  const executar = useFamilia((s) => s.executar);
  const env = useResolucao().env;
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [novo, setNovo] = useState<NovoParametro>(novoVazio);
  const [opcoesAbertas, setOpcoesAbertas] = useState<string | null>(null);
  const registrar: Registrar = (motivo) => {
    setMensagem(motivo);
    return motivo === null;
  };
  const grupos = agruparParametros(familia.parametros);
  const criar = (): void => {
    const motivo = executar('New parameter', (f) => adicionarParametro(f, parametroNovo(novo.id, novo.nome, novo.tipo, novo.escopo)));
    if (registrar(motivo)) {
      setAberto(false);
      setNovo(novoVazio());
    }
  };
  const alternar = (id: string): void => setOpcoesAbertas((atual) => (atual === id ? null : id));
  return (
    <Janela
      titulo={`Family parameters · ${familia.nome}`}
      larga
      rodape={<button className="fam-bt" onClick={() => setAberto((v) => !v)}>New parameter…</button>}
    >
      {mensagem !== null && <div className="fam-dlg-erro" role="alert">{mensagem}</div>}
      {aberto && (
        <div className="fam-dlg-novo">
          <label>Id<input className="fam-dlg-input" value={novo.id} aria-label={t('fam_ui_novo_id')} onChange={(e) => setNovo((n) => ({ ...n, id: e.target.value }))} /></label>
          <label>Name<input className="fam-dlg-input" value={novo.nome} aria-label={t('fam_ui_novo_nome')} onChange={(e) => setNovo((n) => ({ ...n, nome: e.target.value }))} /></label>
          <label>Data type<Lista value={novo.tipo} ariaLabel={t('fam_ui_novo_tipo')} opcoes={TIPOS_PARAMETRO.map((tp) => ({ valor: tp, rotulo: ROTULO_TIPO[tp] }))} onChange={(v) => setNovo((n) => ({ ...n, tipo: v as TipoParametro }))} /></label>
          <label>Scope<Lista value={novo.escopo} ariaLabel={t('fam_ui_novo_escopo')} opcoes={[{ valor: 'tipo', rotulo: ROTULO_ESCOPO.tipo }, { valor: 'instancia', rotulo: ROTULO_ESCOPO.instancia }]} onChange={(v) => setNovo((n) => ({ ...n, escopo: v as Escopo }))} /></label>
          <div className="fam-dlg-novo-acoes">
            <Botao variante="primary" onClick={criar}>Create</Botao>
            <Botao onClick={() => { setAberto(false); setMensagem(null); }}>Cancelar</Botao>
          </div>
        </div>
      )}
      <div className="fam-dlg-scroll">
        <table className="fam-dlg-tabela">
          <thead>
            <tr>
              <th>Name</th><th>Id</th><th>Data type</th><th>Scope</th><th>Default</th>
              <th className="num">Min</th><th className="num">Max</th><th className="num">Step</th>
              <th>Options</th><th>Formula</th><th className="fam-dlg-usos">Uses</th><th />
            </tr>
          </thead>
          <tbody>
            {grupos.map((g) => (
              <Fragment key={g.grupo}>
                <tr className="fam-dlg-grupo"><td colSpan={COLUNAS}>{g.grupo}</td></tr>
                {g.params.map((p) => (
                  <LinhaParametro
                    key={p.id}
                    familia={familia}
                    param={p}
                    env={env}
                    registrar={registrar}
                    opcoesAbertas={opcoesAbertas === p.id}
                    alternarOpcoes={() => alternar(p.id)}
                  />
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <div className="fam-hint">A new id must be unique and start with a letter or _; formulas of up to {LIMITES.formula} characters. Each edit becomes an undo step.</div>
    </Janela>
  );
}

interface PropsLinhaParametro {
  familia: Familia;
  param: Parametro;
  env: Readonly<Record<string, Valor>>;
  registrar: Registrar;
  opcoesAbertas: boolean;
  alternarOpcoes: () => void;
}

function LinhaParametro({ familia, param, env, registrar, opcoesAbertas, alternarOpcoes }: PropsLinhaParametro): ReactElement {
  const { t } = useT();
  const executar = useFamilia((s) => s.executar);
  const usos = usosDoNome(familia, param.id);
  const comFormula = param.formula !== undefined;
  const idFixo = (PARAMETROS_PADRAO as readonly string[]).includes(param.id);

  const gravarNome = (texto: string): boolean => {
    const nome = texto.trim();
    if (nome === '') {
      registrar('The parameter name cannot be empty');
      return false;
    }
    if (nome === param.nome) return true;
    return registrar(executar('Rename parameter', (f) => {
      const alvo = f.parametros.find((x) => x?.id === param.id);
      if (alvo === undefined) return 'parameter does not exist';
      alvo.nome = nome;
      return null;
    }));
  };

  const gravarId = (texto: string): boolean => {
    const novoId = texto.trim();
    if (novoId === param.id) return true;
    return registrar(executar('Rename parameter', (f) => renomearParametro(f, param.id, novoId)));
  };

  const gravarEscopo = (escopo: Escopo): void => {
    registrar(executar(`Edit scope of ${param.id}`, (f) => {
      const alvo = f.parametros.find((x) => x?.id === param.id);
      if (alvo === undefined) return 'parameter does not exist';
      if (escopo === 'instancia' && alvo.formula !== undefined) return 'a parameter with a formula must have “type” scope';
      alvo.escopo = escopo;
      return null;
    }));
  };

  const gravarPadrao = (valor: Valor): boolean => registrar(executar(`Edit parameter ${param.id}`, (f) => {
    const alvo = f.parametros.find((x) => x?.id === param.id);
    if (alvo === undefined) return 'parameter does not exist';
    alvo.padrao = valor;
    return null;
  }));

  const gravarFaixa = (campo: 'min' | 'max' | 'passo', n: number | undefined): boolean => registrar(executar(`Edit parameter ${param.id}`, (f) => {
    const alvo = f.parametros.find((x) => x?.id === param.id);
    if (alvo === undefined) return 'parameter does not exist';
    if (campo === 'passo' && n !== undefined && n <= 0) return 'the step must be greater than zero';
    const min = campo === 'min' ? n : alvo.min;
    const max = campo === 'max' ? n : alvo.max;
    if (min !== undefined && max !== undefined && min > max) return 'the minimum cannot be greater than the maximum';
    if (n === undefined) {
      if (campo === 'min') delete alvo.min;
      else if (campo === 'max') delete alvo.max;
      else delete alvo.passo;
    } else if (campo === 'min') alvo.min = n;
    else if (campo === 'max') alvo.max = n;
    else alvo.passo = n;
    return null;
  }));

  const gravarFormula = (texto: string): boolean => registrar(executar(`Edit formula of ${param.id}`, (f) => {
    const alvo = f.parametros.find((x) => x?.id === param.id);
    if (alvo === undefined) return 'parameter does not exist';
    const limpo = texto.trim();
    if (limpo === '') {
      delete alvo.formula;
      return null;
    }
    if (limpo.length > LIMITES.formula) return `the formula is longer than ${LIMITES.formula} caracteres`;
    alvo.formula = limpo;
    return null;
  }));

  const excluir = (): void => {
    registrar(executar('Delete parameter', (f) => excluirParametro(f, param.id)));
  };

  const tituloFormula = !aceitaFormula(param.tipo)
    ? 'This data type does not accept a formula'
    : param.escopo === 'instancia'
      ? 'Change the scope to Type to use a formula'
      : 'Empty removes the formula';

  return (
    <Fragment>
      <tr>
        <td className="fam-dlg-nome"><CampoTexto valor={param.nome} ariaLabel={`Name of ${param.id}`} aoGravar={gravarNome} /></td>
        <td className="fam-dlg-id">
          <CampoTexto
            valor={param.id}
            ariaLabel={`Id of ${param.nome}`}
            aoGravar={gravarId}
            desabilitado={idFixo}
            titulo={idFixo ? 'Width, height and depth cannot be renamed' : 'Id used in formulas'}
          />
        </td>
        <td>{ROTULO_TIPO[param.tipo]}</td>
        <td>
          <span title={comFormula ? t('fam_ui_escopo_formula') : undefined}>
            <Lista
              value={comFormula ? 'tipo' : param.escopo}
              disabled={comFormula}
              ariaLabel={t('fam_ui_escopo_de', { id: param.id })}
              opcoes={[{ valor: 'tipo', rotulo: ROTULO_ESCOPO.tipo }, { valor: 'instancia', rotulo: ROTULO_ESCOPO.instancia }]}
              onChange={(v) => gravarEscopo(v as Escopo)}
            />
          </span>
        </td>
        <td><CampoPadrao param={param} env={env} aoGravar={gravarPadrao} /></td>
        <td className="num">{temFaixa(param.tipo) ? <CampoNumero valor={param.min} ariaLabel={`Minimum of ${param.id}`} aoGravar={(n) => gravarFaixa('min', n)} /> : '—'}</td>
        <td className="num">{temFaixa(param.tipo) ? <CampoNumero valor={param.max} ariaLabel={`Maximum of ${param.id}`} aoGravar={(n) => gravarFaixa('max', n)} /> : '—'}</td>
        <td className="num">{temFaixa(param.tipo) ? <CampoNumero valor={param.passo} ariaLabel={`Step of ${param.id}`} aoGravar={(n) => gravarFaixa('passo', n)} /> : '—'}</td>
        <td>{temOpcoes(param.tipo) ? <button className="fam-bt" onClick={alternarOpcoes}>Options…</button> : '—'}</td>
        <td>
          <CampoFormula
            valor={param.formula ?? ''}
            aoGravar={gravarFormula}
            ariaLabel={`Formula of ${param.id}`}
            desabilitado={!aceitaFormula(param.tipo) || param.escopo === 'instancia'}
            titulo={tituloFormula}
          />
        </td>
        <td className="fam-dlg-usos" title={usos.length === 0 ? 'Not used' : usos.join('\n')}>{usos.length}</td>
        <td><button className="fam-bt fam-dlg-excluir" onClick={excluir}>Delete</button></td>
      </tr>
      {opcoesAbertas && temOpcoes(param.tipo) && (
        <tr><td colSpan={COLUNAS}><FamiliaOpcoes param={param} registrar={registrar} /></td></tr>
      )}
    </Fragment>
  );
}
