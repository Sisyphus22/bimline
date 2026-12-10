import { useState, useSyncExternalStore, type ReactElement } from 'react';
import { type Capability, type PluginView } from '@hestia/plugin-api';
import { useT } from '../../editor/i18n.ts';
import { useUi } from '../../editor/state.ts';
import { pluginHost } from '../../plugins/appPorts.ts';
import { gravarToken, lerToken, mensagemDeCausa, tokenNoCofreDoSistema } from '../../plugins/pluginTokens.ts';
import { capabilityLabel, stateHelp, stateLabel } from '../../plugins/pluginLabels.ts';
import { Alternar, Aviso, Botao, Dica, Rodape, Secao } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';

const fechar = (): void => useUi.setState({ dialog: null, dialogArg: null });

/** Campo do token de pareamento: guarda, apaga e mostra se há token; o valor nunca volta para a tela. */
function TokenField({ p, lang }: { p: PluginView; lang: string }): ReactElement {
  const host = pluginHost();
  const tx = (a: string, b: string): string => (lang === 'pt' ? a : b);
  const [texto, setTexto] = useState('');
  const [ruim, setRuim] = useState(false);
  const [tem, setTem] = useState(() => lerToken(p.key) !== undefined);
  const salvar = (): void => {
    const ok = gravarToken(p.key, texto);
    setRuim(!ok);
    if (!ok) return;
    setTexto('');
    setTem(true);
    host.tokenChanged(p.key);
  };
  const apagar = (): void => { gravarToken(p.key, null); setTem(false); host.tokenChanged(p.key); };
  const semAuth = p.state === 'connected' && p.authenticated === false;
  return (
    <div data-testid="token-field">
      <Secao titulo={tx('Pairing token', 'Pairing token')}>
        <div role="status" className="dlg-small dlg-muted">{tem ? tx('Token configurado.', 'Token set.') : tx('No token set.', 'No token set.')}{p.authenticated ? ` ${tx('Connection authenticated.', 'Connection authenticated.')}` : ''}</div>
        <div className="dlg-row">
          <input className="input dlg-min260" type="password" autoComplete="off" spellCheck={false} aria-label={tx('Pairing token', 'Pairing token')} placeholder={tx('Paste the external program\'s token', 'Paste the external program token')} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <Botao onClick={salvar} disabled={!texto.trim()}>{tx('Save token', 'Save token')}</Botao>
          {tem ? <Botao onClick={apagar}>{tx('Apagar token', 'Delete token')}</Botao> : null}
        </div>
        {ruim ? <Aviso nivel="erro">{tx('Invalid token: use 32 to 256 characters, no spaces.', 'Invalid token: use 32 to 256 characters, no spaces.')}</Aviso> : null}
        <Dica>{tx('The external program shows the token only once, the first time it runs (and keeps it in a file of its own). The token is never sent over the network: it only proves that you know it.', 'The external program shows the token once, on first run (and keeps it in a file only you can read). The token is never sent over the network: it only proves you know it.')}</Dica>
        {!tokenNoCofreDoSistema() ? <Dica>{tx('Note: in this app the token is kept in browser storage, which is less secure than the system keychain.', 'Note: in this app the token is kept in browser storage, which is less secure than the system vault.')}</Dica> : null}
        {semAuth ? <Aviso nivel="aviso">{tx('Connected WITHOUT pairing (development mode). Any program on this computer could read the scene. Do not use it this way day to day.', 'Connected WITHOUT pairing (development mode). Any program on this computer could read the scene. Do not use it this way day to day.')}</Aviso> : null}
      </Secao>
    </div>
  );
}

function Card({ p, lang }: { p: PluginView; lang: string }): ReactElement {
  const host = pluginHost();
  const pt = lang === 'pt';
  const tx = (a: string, b: string): string => (pt ? a : b);
  // Antes de habilitar (ou se nada foi concedido ainda) a escolha começa pelo sugerido; depois, pelo que está concedido.
  const [draft, setDraft] = useState<Capability[]>(() => (p.enabled || p.grants.length ? p.grants : p.suggested));
  const shown: Capability[] = p.manifest ? p.manifest.capabilities : (p.suggested.length ? p.suggested : []);
  const dirty = draft.length !== p.grants.length || draft.some((c) => !p.grants.includes(c));
  const toggle = (c: Capability): void => setDraft((d) => (d.includes(c) ? d.filter((x) => x !== c) : [...d, c]));
  const live = p.state === 'connected';
  return (
    <section className="prow-card dlg-card" aria-label={p.label}>
      <div className="dlg-row">
        <strong>{p.manifest?.name ?? p.label}</strong>
        {p.manifest ? <span className="dlg-small dlg-muted">{tx('versão', 'version')} {p.manifest.version} · API {p.manifest.hestiaApi}</span> : null}
        <span role="status" data-state={p.state} className="dlg-status dlg-state">● {stateLabel(p.state, lang)}</span>
      </div>
      <div className="dlg-small dlg-muted">{stateHelp(p.state, lang, !!p.error)}</div>
      {p.error ? <Aviso nivel="erro">{p.error.cause ? mensagemDeCausa(p.error.cause, lang) : p.error.message}</Aviso> : null}
      <TokenField p={p} lang={lang} />
      <div className="dlg-small dlg-muted">{tx('Local address', 'Local address')}: {p.endpoint.host}:{p.endpoint.port}</div>

      {shown.length > 0 ? (
        <Secao titulo={tx('Permissions', 'Permissions')}>
          <div className="dlg-col-4">
            {shown.map((c) => (
              <Alternar key={c} checked={draft.includes(c)} onChange={() => toggle(c)}>{capabilityLabel(c, lang)}</Alternar>
            ))}
          </div>
          {p.enabled && dirty ? <Botao onClick={() => host.setGrants(p.key, draft)}>{tx('Apply permissions', 'Apply permissions')}</Botao> : null}
          {live && p.pending.length > 0 ? <Dica>{tx('The plugin asked for, and does not have yet:', 'Requested but not granted:')} {p.pending.map((c) => capabilityLabel(c, lang)).join('; ')}</Dica> : null}
        </Secao>
      ) : null}

      {live ? (
        <div role="group" aria-label={tx('Camera', 'Camera')} className="dlg-mb-sm">
          <b>{tx('Camera', 'Camera')}: </b>
          <label><input type="radio" name={`cam-${p.key}`} checked={p.cameraMode === 'follow-hestia'} onChange={() => host.setCameraMode(p.key, 'follow-hestia')} /> {tx('Seguir o Bimline', 'Follow Bimline')}</label>{' '}
          <label><input type="radio" name={`cam-${p.key}`} disabled={!p.granted.includes('camera.write')} checked={p.cameraMode === 'plugin-drives'} onChange={() => host.setCameraMode(p.key, 'plugin-drives')} /> {tx('O renderizador dirige', 'Renderer drives')}</label>
        </div>
      ) : null}

      <div className="dlg-row dlg-mt">
        {p.enabled
          ? <Botao onClick={() => host.disable(p.key)}>{tx('Desabilitar', 'Disable')}</Botao>
          : <Botao variante="primary" onClick={() => host.enable(p.key, draft)}>{tx('Habilitar', 'Enable')}</Botao>}
        {p.enabled && !live && p.state !== 'connecting' ? <Botao onClick={() => void host.connect(p.key)}>{p.state === 'incompatible' || p.manifest ? tx('Reconectar', 'Reconnect') : tx('Conectar', 'Connect')}</Botao> : null}
        {p.enabled && (live || p.state === 'connecting' || p.state === 'reconnecting') ? <Botao onClick={() => host.disconnect(p.key)}>{tx('Desconectar', 'Disconnect')}</Botao> : null}
        {!p.builtin ? <Botao onClick={() => host.remove(p.key)}>{tx('Remove from list', 'Remove from list')}</Botao> : null}
      </div>
    </section>
  );
}

/**
 * Suplementos › Ferramentas externas: lista os plugins de integração, mostra versão e estado e permite habilitar,
 * conectar, desconectar e conceder permissões. Não instala, baixa nem inicia programas (docs/plugins/04-runtime-web.md).
 */
export function ExternalToolsDialog(): ReactElement {
  const { lang } = useT();
  const host = pluginHost();
  const list = useSyncExternalStore((cb) => host.subscribe(cb), () => host.list());
  const [label, setLabel] = useState('');
  const [port, setPort] = useState('');
  const [bad, setBad] = useState(false);
  const pt = lang === 'pt';
  const tx = (a: string, b: string): string => (pt ? a : b);
  const add = (): void => {
    const key = host.add(label, { host: '127.0.0.1', port: Number(port) });
    setBad(key === null);
    if (key) { setLabel(''); setPort(''); }
  };
  return (
    <Dialog title={tx('Ferramentas externas', 'External Tools')} sub={tx('Integration plugins', 'Integration plugins')} size="wide" onClose={fechar}
      footer={<Rodape onFechar={fechar} />}>
      <Dica>
        {tx(
          'Bimline only connects to programs that YOU have already opened on this computer (local address). It does not install, download or start programs. Each plugin only gets the permissions you tick.',
          'Bimline only connects to programs YOU already started on this computer (local address). It never installs, downloads or launches programs. Each plugin only gets the permissions you tick.',
        )}
      </Dica>
      {list.map((p) => <Card key={p.key} p={p} lang={lang} />)}
      <Secao titulo={tx('Add plugin by local port', 'Add a plugin by local port')} recolhivel estadoId="ferramentas-externas.adicionar">
        <div className="dlg-row dlg-mt">
          <input aria-label={tx('Name', 'Name')} placeholder={tx('Name', 'Name')} value={label} onChange={(e) => setLabel(e.target.value)} />
          <span>127.0.0.1:</span>
          <input aria-label={tx('Port', 'Port')} placeholder="47801" inputMode="numeric" value={port} onChange={(e) => setPort(e.target.value)} className="dlg-w90" />
          <Botao onClick={add} disabled={!label.trim() || !port}>{tx('Adicionar', 'Add')}</Botao>
        </div>
        {bad ? <Aviso nivel="erro">{tx('Use a port between 1024 and 65535. Only local addresses are accepted.', 'Use a port between 1024 and 65535. Only local addresses are accepted.')}</Aviso> : null}
      </Secao>
    </Dialog>
  );
}
