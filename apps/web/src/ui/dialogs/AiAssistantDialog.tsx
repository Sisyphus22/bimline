import { useEffect, useRef, useState, useSyncExternalStore, type ReactElement } from 'react';
import { useUi } from '../../editor/state.ts';
import { aiBatch, aiReadyMessage, askAi, useAiSession, EXPLAIN_PROMPT } from '../../ai/aiSession.ts';
import { providerInfo, resolved, useAiSettings } from '../../ai/aiProviders.ts';
import { Aviso, Botao, Dica, Rodape } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';
import './ai.css';

const fechar = (): void => useUi.setState({ dialog: null, dialogArg: null });

const EXAMPLES = [
  'Add a 4 x 5 m bedroom with a door and a window',
  'Make all walls on this level 3 m high',
  'How many doors and windows are there?',
];

/**
 * AI Assistant (ribbon tab AI). The user types a request; the AI answers and may PROPOSE changes. The proposal is
 * tried on a copy of the project first and shown here with its counts and errors; nothing changes until "Apply".
 * Everything the AI writes is shown as plain text only.
 */
export function AiAssistantDialog(): ReactElement {
  const { messages, busy } = useAiSession();
  const settings = useAiSettings();
  const batch = useSyncExternalStore(aiBatch.subscribe, aiBatch.snapshot, aiBatch.snapshot);
  const [text, setText] = useState('');
  const fim = useRef<HTMLDivElement>(null);
  const arg = useUi((s) => s.dialogArg);
  const ready = aiReadyMessage();
  const r = resolved(settings);

  // "Explain model" opens this window and sends its question once.
  useEffect(() => {
    if (arg === 'explain' && !ready) {
      useUi.setState({ dialogArg: null });
      void askAi(EXPLAIN_PROMPT);
    }
  }, [arg, ready]);

  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }); }, [messages.length, busy, batch.pending]);

  const send = (): void => {
    if (!text.trim() || busy) return;
    void askAi(text);
    setText('');
  };

  const p = batch.pending;
  return (
    <Dialog title="AI Assistant" sub={`${providerInfo(r.provider).label} · ${r.model}`} size="mid" onClose={fechar}
      footer={<Rodape
        esquerda={<>
          <Botao onClick={() => useUi.setState({ dialog: 'aiSettings', dialogArg: null })}>AI Settings…</Botao>
          {messages.length ? <Botao onClick={() => useAiSession.getState().clear()} disabled={busy}>New conversation</Botao> : null}
        </>}
        onFechar={fechar}
      />}>
      <div className="ai-chat">
        {ready ? (
          <Aviso nivel="aviso">{ready} <Botao variante="small" onClick={() => useUi.setState({ dialog: 'aiSettings', dialogArg: null })}>Open AI Settings</Botao></Aviso>
        ) : null}
        {messages.length === 0 && !ready ? (
          <div className="ai-empty">
            <p>Ask for a change or a question about this level. The AI only <b>proposes</b> changes: you see a preview and decide.</p>
            <p className="ai-faint">Try:</p>
            <div className="ai-examples">
              {EXAMPLES.map((e) => <Botao key={e} variante="small" onClick={() => setText(e)}>{e}</Botao>)}
            </div>
          </div>
        ) : null}
        <div className="ai-log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`ai-msg ai-${m.role}`}>
              <div className="ai-who">{m.role === 'user' ? 'You' : m.role === 'error' ? 'Problem' : 'AI'}</div>
              <div className="ai-text">{m.text}</div>
              {m.done?.length ? <ul className="ai-list">{m.done.map((d, j) => <li key={j}>{d}</li>)}</ul> : null}
              {m.skipped?.length ? <ul className="ai-list ai-faint">{m.skipped.map((d, j) => <li key={j}>Skipped: {d}</li>)}</ul> : null}
            </div>
          ))}
          {busy ? <div className="ai-msg ai-assistant"><div className="ai-who">AI</div><div className="ai-text ai-faint">Thinking…</div></div> : null}
          {p ? (
            <div className="ai-proposal" data-testid="ai-proposal">
              <b>Preview of the proposed change</b>
              <ul className="ai-list">
                <li>{p.rehearsal.created} element(s) created</li>
                <li>{p.rehearsal.changed} changed</li>
                <li>{p.rehearsal.deleted} deleted</li>
              </ul>
              {p.rehearsal.errors.length ? (
                <Aviso nivel="erro">It cannot be applied: {p.rehearsal.errors.slice(0, 3).map((e) => e.message).join(' · ')}. Ask the AI to try another way.</Aviso>
              ) : null}
              <div className="ai-row">
                <Botao variante="primary" disabled={!p.rehearsal.ok} onClick={() => aiBatch.confirm()}>Apply</Botao>
                <Botao onClick={() => aiBatch.cancel()}>Discard</Botao>
              </div>
            </div>
          ) : null}
          {!p && batch.applied && aiBatch.canUndo() ? (
            <div className="ai-row">
              <span className="ai-faint">Applied: {batch.applied.created} created, {batch.applied.changed} changed, {batch.applied.deleted} deleted.</span>
              <Botao variante="small" onClick={() => aiBatch.undo()}>Undo</Botao>
            </div>
          ) : null}
          <div ref={fim} />
        </div>
        <div className="ai-input">
          <textarea
            className="input ai-textarea"
            value={text}
            placeholder={ready ? 'Set up AI Settings first' : 'Describe what you want… (Enter sends, Shift+Enter for a new line)'}
            aria-label="Request for the AI"
            disabled={!!ready}
            rows={3}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
            }}
          />
          <div className="ai-row">
            <Botao variante="primary" onClick={send} disabled={!!ready || busy || !text.trim()}>{busy ? 'Waiting…' : 'Send'}</Botao>
            <Botao onClick={() => void askAi(EXPLAIN_PROMPT)} disabled={!!ready || busy}>Explain model</Botao>
          </div>
          <Dica>Your request and a summary of this level (no files or images) are sent to {providerInfo(r.provider).label}.</Dica>
        </div>
      </div>
    </Dialog>
  );
}
