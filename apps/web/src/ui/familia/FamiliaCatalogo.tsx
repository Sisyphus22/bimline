import {
  CATALOGO_PADRAO,
  exportarCatalogo,
  importarCatalogo,
  mesclarCatalogo,
  validarCatalogo,
  type Catalogo,
} from '@hestia/model';
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';
import { Janela } from './FamiliaJanela.tsx';
import { FamiliaCatalogoChapas } from './FamiliaCatalogoChapas.tsx';
import { FamiliaCatalogoFerragens } from './FamiliaCatalogoFerragens.tsx';
import { FamiliaCatalogoFitas } from './FamiliaCatalogoFitas.tsx';
import { FamiliaAvisoDesfazer } from './FamiliaAvisoDesfazer.tsx';
import { useAvisoDesfazer } from './familiaAvisoDesfazer.ts';
import { problemasDoCatalogo } from './familiaCatalogo.ts';
import { useFamilia } from './familiaStore.ts';
import './familiaCatalogo.css';
import './familiaDialogos.css';

/** Catálogo de marcenaria: três abas editáveis, validação, importar/exportar e restaurar o padrão. */

type Aba = 'chapas' | 'fitas' | 'ferragens';

const ABAS: ReadonlyArray<{ id: Aba; rotulo: string }> = [
  { id: 'chapas', rotulo: 'Boards' },
  { id: 'fitas', rotulo: 'Edge bands' },
  { id: 'ferragens', rotulo: 'Hardware' },
];

interface Importacao {
  catalogo: Catalogo;
  ignorados: Array<{ tipo: 'chapa' | 'fita' | 'ferragem'; id: string; motivo: string }>;
}

export function FamiliaCatalogo(): ReactElement {
  const catalogo = useFamilia((s) => s.catalogo);
  const setCatalogo = useFamilia((s) => s.setCatalogo);
  const [aba, setAba] = useState<Aba>('chapas');
  const [importacao, setImportacao] = useState<Importacao | null>(null);
  const [erroImportacao, setErroImportacao] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const entradaArquivo = useRef<HTMLInputElement>(null);

  const problemas = validarCatalogo(catalogo);
  const visiveis = problemasDoCatalogo(catalogo, 5);

  const aoEscolherArquivo = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (arquivo === undefined) return;
    try {
      const texto = await arquivo.text();
      const dados: unknown = JSON.parse(texto);
      setImportacao(importarCatalogo(dados));
      setErroImportacao(null);
      setAviso(null);
    } catch (erro) {
      setImportacao(null);
      setErroImportacao(erro instanceof Error ? erro.message : String(erro));
    }
  };

  const mesclarImportado = (): void => {
    if (importacao === null) return;
    const resultado = mesclarCatalogo(catalogo, importacao.catalogo);
    setCatalogo(resultado.catalogo);
    setAviso(resultado.ignorados.length === 0
      ? 'Catalogue imported and merged.'
      : `Catalogue merged; ${resultado.ignorados.length} id(s) already existed and were kept.`);
    setImportacao(null);
  };

  const substituirImportado = (): void => {
    if (importacao === null) return;
    setCatalogo(importacao.catalogo);
    setAviso('Catalogue replaced by the imported file.');
    setImportacao(null);
  };

  /** Restaura direto; a faixa oferece Desfazer por 8 s, que devolve o catálogo anterior. */
  const restaurar = (): void => {
    const anterior = structuredClone(catalogo);
    setCatalogo(structuredClone(CATALOGO_PADRAO));
    useAvisoDesfazer.getState().mostrar('Default catalogue restored.', () => setCatalogo(anterior), 8000);
  };

  const exportar = (): void => {
    const dados = JSON.stringify(exportarCatalogo(catalogo), null, 2);
    const url = URL.createObjectURL(new Blob([dados], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'catalogo-hestia.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <Janela
      titulo="Joinery catalogue"
      larga
      rodape={<>
        <button className="fam-bt" onClick={restaurar}>Restore default</button>
        <button className="fam-bt" onClick={() => entradaArquivo.current?.click()}>Import…</button>
        <button className="fam-bt" onClick={exportar}>Export…</button>
        <input ref={entradaArquivo} type="file" accept=".json,application/json" hidden onChange={(e) => { void aoEscolherArquivo(e); }} />
      </>}
    >
      <div className="fam-cat-abas" role="tablist" aria-label="Catalogue">
        {ABAS.map((a) => (
          <button
            key={a.id}
            role="tab"
            aria-selected={aba === a.id}
            className={`fam-cat-aba${aba === a.id ? ' on' : ''}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      <FamiliaAvisoDesfazer />

      <div className="fam-cat-aviso">Example values: confirm sizes and costs with your supplier.</div>

      {visiveis.length > 0 && (
        <div className="fam-cat-erro" role="alert">
          <div>{problemas.length} problem(s) in the catalogue:</div>
          <ul>
            {visiveis.map((mensagem, i) => <li key={i}>{mensagem}</li>)}
          </ul>
          {problemas.length > visiveis.length && <div>… and {problemas.length - visiveis.length}.</div>}
        </div>
      )}

      {erroImportacao !== null && <div className="fam-cat-erro" role="alert">{erroImportacao}</div>}
      {aviso !== null && <div className="fam-cat-sucesso">{aviso}</div>}

      {importacao !== null && (
        <div className="fam-cat-import">
          <div>
            Importado: {importacao.catalogo.chapas.length} chapa(s), {importacao.catalogo.fitas.length} edge band(s) and {importacao.catalogo.ferragens.length} ferragem(ns).
          </div>
          {importacao.ignorados.length > 0 && (
            <div className="fam-cat-ignorados">
              <div>{importacao.ignorados.length} item(s) skipped:</div>
              <ul>
                {importacao.ignorados.map((item, i) => (
                  <li key={i}>{item.tipo} “{item.id}”: {item.motivo}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="fam-cat-import-acoes">
            <button className="fam-bt pri" onClick={mesclarImportado}>Merge</button>
            <button className="fam-bt" onClick={substituirImportado}>Replace</button>
            <button className="fam-bt" onClick={() => setImportacao(null)}>Cancelar</button>
          </div>
          <div className="fam-hint">Merging keeps the current catalogue entry when the id already exists.</div>
        </div>
      )}

      {aba === 'chapas' && <FamiliaCatalogoChapas catalogo={catalogo} aoMudar={setCatalogo} />}
      {aba === 'fitas' && <FamiliaCatalogoFitas catalogo={catalogo} aoMudar={setCatalogo} />}
      {aba === 'ferragens' && <FamiliaCatalogoFerragens catalogo={catalogo} aoMudar={setCatalogo} />}
    </Janela>
  );
}
