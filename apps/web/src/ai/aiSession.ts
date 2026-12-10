/**
 * The AI Assistant's conversation and its link to the editor. Proposed changes go through `BatchPreview`
 * (dry run on a copy of the project, counts and errors shown, applied only on "Apply", one Undo step).
 */
import { create } from 'zustand';
import { editor } from '../editor/controller.ts';
import { useUi } from '../editor/state.ts';
import { appModelPort } from '../plugins/appModelPort.ts';
import { BatchPreview } from '../plugins/batchPreview.ts';
import { SYSTEM_PROMPT, convertActions, parseAiReply, projectSummary } from './aiCore.ts';
import { chat, notReady, resolved, useAiSettings, type ChatTurn } from './aiProviders.ts';

/** Name shown in the preview and in the Undo list ("AI Assistant: ..."). */
export const AI_ID = 'AI Assistant';

export interface AiMessage {
  role: 'user' | 'assistant' | 'error';
  text: string;
  /** Changes the assistant proposed with this answer (plain English). */
  done?: string[];
  skipped?: string[];
}

interface AiSessionState {
  messages: AiMessage[];
  busy: boolean;
  /** Turns sent to the AI again on the next request, so follow-ups like "make it bigger" work. */
  history: ChatTurn[];
  clear: () => void;
}

export const useAiSession = create<AiSessionState>((set) => ({
  messages: [],
  busy: false,
  history: [],
  clear: () => {
    aiBatch.cancel();
    set({ messages: [], history: [] });
  },
}));

export const aiBatch = new BatchPreview({
  model: appModelPort,
  canWrite: () => true,
  version: () => editor.store.version,
  undo: () => editor.store.undo(),
  onOutcome: (o) => {
    if (o.kind === 'applied') useUi.setState({ status: `AI Assistant: applied (${o.created} created, ${o.changed} changed, ${o.deleted} deleted). Ctrl+Z undoes it.` });
    else if (o.kind === 'undone') useUi.setState({ status: 'AI Assistant: change undone.' });
    else if (o.kind === 'error') useUi.setState({ status: `AI Assistant: ${o.detail}` });
  },
});

const HISTORY_TURNS = 8;

export const EXPLAIN_PROMPT = 'Describe this model for me in plain words: what is on this level, the rooms and their approximate sizes, walls, doors and windows, and anything that looks unfinished or odd. Do not propose changes.';

export function aiReadyMessage(): string | null {
  return notReady(resolved(useAiSettings.getState()));
}

/** Sends one request. Never throws: errors become a message in the conversation. */
export async function askAi(prompt: string): Promise<void> {
  const text = prompt.trim();
  const st = useAiSession.getState();
  if (!text || st.busy) return;
  aiBatch.cancel();
  useAiSession.setState({ busy: true, messages: [...st.messages, { role: 'user', text }] });
  const add = (m: AiMessage): void => useAiSession.setState((s) => ({ messages: [...s.messages, m] }));
  try {
    const settings = resolved(useAiSettings.getState());
    const levelId = useUi.getState().levelId;
    const project = editor.store.project;
    const user = `Current model (summary):\n${projectSummary(project, levelId)}\n\nUser request:\n${text}`;
    const turns: ChatTurn[] = [...st.history.slice(-HISTORY_TURNS), { role: 'user', content: user }];
    const answer = await chat(settings, SYSTEM_PROMPT, turns);
    const parsed = parseAiReply(answer);
    // Only the request itself is kept in the history (not the whole summary again), to keep follow-ups short.
    useAiSession.setState((s) => ({ history: [...s.history, { role: 'user' as const, content: text }, { role: 'assistant' as const, content: answer }].slice(-HISTORY_TURNS) }));
    if (parsed.actions.length === 0) {
      add({ role: 'assistant', text: parsed.reply || '(no answer)' });
      return;
    }
    const conv = convertActions(parsed.actions, { project, levelId, newId: (prefix) => appModelPort.newId(AI_ID, prefix) });
    add({ role: 'assistant', text: parsed.reply || 'Here is what I propose.', done: conv.done, ...(conv.skipped.length ? { skipped: conv.skipped } : {}) });
    if (conv.commands.length > 0) {
      const label = (parsed.reply || text).split(/[.!?\n]/)[0]!.slice(0, 70) || 'changes';
      aiBatch.offer(AI_ID, AI_ID, { proposal: { label, commands: conv.commands, note: parsed.reply } });
    }
  } catch (e) {
    add({ role: 'error', text: e instanceof Error ? e.message : String(e) });
  } finally {
    useAiSession.setState({ busy: false });
  }
}
