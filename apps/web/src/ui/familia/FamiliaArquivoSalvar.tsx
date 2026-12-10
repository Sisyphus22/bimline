import { exportarFamilias, serializar, type Familia } from '@hestia/model';
import { useState, type ReactElement } from 'react';
import { armazenamentoDoNavegador, baixarTexto, guardarModelo, lerMeusModelos } from './meusModelos.ts';

interface Mensagem {
  texto: string;
  erro: boolean;
}

/** Bloco "Salvar" do diálogo de arquivo: baixa a família corrente ou guarda em "Meus modelos". */
export function FamiliaArquivoSalvar({ familia }: { familia: Familia }): ReactElement {
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  const baixar = (): void => {
    baixarTexto(`${familia.id}.hestia-familia.json`, serializar(exportarFamilias([familia])));
    setMensagem({ texto: `File “${familia.id}.hestia-familia.json” created.`, erro: false });
  };

  const guardar = (): void => {
    const storage = armazenamentoDoNavegador();
    if (storage === null) {
      setMensagem({ texto: 'The browser does not allow saving templates.', erro: true });
      return;
    }
    guardarModelo(storage, familia);
    const salvos = lerMeusModelos(storage);
    const guardou = salvos.some((f) => f.id === familia.id);
    setMensagem(guardou
      ? { texto: `“${familia.nome}” saved in My templates.`, erro: false }
      : { texto: 'Could not save the template in this browser.', erro: true });
  };

  return (
    <section className="fam-arq-bloco">
      <h3>Save</h3>
      <div className="fam-arq-nome">Current family: <b>{familia.nome}</b></div>
      <div className="fam-arq-acoes">
        <button type="button" className="fam-bt" onClick={baixar}>Download file</button>
        <button type="button" className="fam-bt" onClick={guardar}>Save to My templates</button>
      </div>
      {mensagem !== null && (
        <div className={`fam-msg${mensagem.erro ? ' erro' : ''}`} role={mensagem.erro ? 'alert' : 'status'}>{mensagem.texto}</div>
      )}
      <div className="fam-hint">The file holds only this family; “My templates” stays in this browser (up to 100 families).</div>
    </section>
  );
}
