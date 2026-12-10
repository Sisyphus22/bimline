import { useState, type KeyboardEvent, type ReactElement } from 'react';
import { useUi } from '../../editor/state.ts';
import { PROVIDERS, chat, providerInfo, resolved, useAiSettings, type AiSettings, type ProviderId } from '../../ai/aiProviders.ts';
import { Aviso, Botao, Dica, LinhaCampo, Lista, Rodape } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';
import './ai.css';

const fechar = (): void => useUi.setState({ dialog: null, dialogArg: null });

/** AI Settings: which AI service, which model, the user's own key and (for local or other services) the address. */
export function AiSettingsDialog(): ReactElement {
  const saved = useAiSettings();
  const [s, setS] = useState<AiSettings>({ provider: saved.provider, models: { ...saved.models }, keys: { ...saved.keys }, urls: { ...saved.urls } });
  const [test, setTest] = useState<{ kind: 'info' | 'erro'; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const info = providerInfo(s.provider);
  const r = resolved(s);
  const field = (k: 'models' | 'keys' | 'urls', v: string): void => setS((o) => ({ ...o, [k]: { ...o[k], [o.provider]: v } }));
  const stop = (e: KeyboardEvent): void => e.stopPropagation();

  const runTest = async (): Promise<void> => {
    setTesting(true);
    setTest(null);
    try {
      const answer = await chat(r, 'Answer with one JSON object: {"reply": "..."}', [{ role: 'user', content: 'Say hello to a Bimline user in five words.' }]);
      setTest({ kind: 'info', text: `It works. The AI said: ${answer.slice(0, 200)}` });
    } catch (e) {
      setTest({ kind: 'erro', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog title="AI Settings" size="narrow" onClose={fechar}
      footer={<Rodape
        esquerda={<Botao onClick={() => void runTest()} disabled={testing}>{testing ? 'Testing…' : 'Test connection'}</Botao>}
        onCancelar={fechar}
        onOk={() => { saved.save(s); useUi.setState({ dialog: 'aiAssistant', dialogArg: null }); }}
        rotuloOk="Save"
      />}>
      <div className="ai-settings">
        <LinhaCampo rotulo="AI service">
          {(id) => <Lista id={id} value={s.provider} opcoes={PROVIDERS.map((p) => ({ valor: p.id, rotulo: p.label }))} onChange={(v) => { setS((o) => ({ ...o, provider: v as ProviderId })); setTest(null); }} />}
        </LinhaCampo>
        <LinhaCampo rotulo="Model" dica={info.models.length ? `For example: ${info.models.join(', ')}` : 'The model name your service uses.'}>
          {(id, d) => <input id={id} aria-describedby={d} className="input wide" value={s.models[s.provider] ?? ''} placeholder={info.defaultModel || 'model name'} list="ai-model-list" onChange={(e) => field('models', e.target.value)} onKeyDown={stop} />}
        </LinhaCampo>
        <datalist id="ai-model-list">{info.models.map((m) => <option key={m} value={m} />)}</datalist>
        {info.needsUrl ? (
          <LinhaCampo rotulo="Address">
            {(id) => <input id={id} className="input wide" value={s.urls[s.provider] ?? ''} placeholder={info.defaultUrl} onChange={(e) => field('urls', e.target.value)} onKeyDown={stop} />}
          </LinhaCampo>
        ) : null}
        {info.needsKey ? (
          <LinhaCampo rotulo="Your key" dica={info.keyHelp}>
            {(id, d) => <input id={id} aria-describedby={d} className="input wide" type="password" autoComplete="off" value={s.keys[s.provider] ?? ''} placeholder="paste your key here" onChange={(e) => field('keys', e.target.value)} onKeyDown={stop} />}
          </LinhaCampo>
        ) : <Dica>{info.keyHelp}</Dica>}
        {test ? <Aviso nivel={test.kind}>{test.text}</Aviso> : null}
        <Dica>Each person uses their own AI account. The key is saved only on this computer and is sent only to the service it belongs to. AI services may charge for use.</Dica>
      </div>
    </Dialog>
  );
}
