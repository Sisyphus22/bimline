/**
 * Talking to the AI service the user picked. Each person uses their own account and key; the key is kept only in
 * this computer's app storage and is sent only to the service it belongs to.
 */
import { create } from 'zustand';

export type ProviderId = 'anthropic' | 'openai' | 'gemini' | 'ollama' | 'custom';

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  defaultModel: string;
  /** Suggestions shown under the model field. */
  models: string[];
  needsKey: boolean;
  needsUrl: boolean;
  defaultUrl?: string;
  keyHelp: string;
}

export const PROVIDERS: ProviderInfo[] = [
  {
    id: 'anthropic', label: 'Claude (Anthropic)', defaultModel: 'claude-sonnet-5-5', models: ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'],
    needsKey: true, needsUrl: false, keyHelp: 'Create a key at console.anthropic.com → API Keys.',
  },
  {
    id: 'openai', label: 'ChatGPT (OpenAI)', defaultModel: 'gpt-5.6-terra', models: ['gpt-5.6-terra', 'gpt-5.6-sol', 'gpt-5.6-luna'],
    needsKey: true, needsUrl: false, keyHelp: 'Create a key at platform.openai.com → API keys.',
  },
  {
    id: 'gemini', label: 'Gemini (Google)', defaultModel: 'gemini-3.8-flash', models: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'],
    needsKey: true, needsUrl: false, keyHelp: 'Create a key at aistudio.google.com → Get API key.',
  },
  {
    id: 'ollama', label: 'Ollama (free, runs on this computer)', defaultModel: 'llama3.1', models: ['llama3.1', 'qwen2.5', 'mistral'],
    needsKey: false, needsUrl: true, defaultUrl: 'http://localhost:11434',
    keyHelp: 'Install Ollama from ollama.com, run "ollama pull llama3.1", and allow Bimline with OLLAMA_ORIGINS=* before starting Ollama.',
  },
  {
    id: 'custom', label: 'Other (OpenAI-compatible)', defaultModel: '', models: [],
    needsKey: true, needsUrl: true, defaultUrl: 'https://openrouter.ai/api/v1',
    keyHelp: 'Any service that speaks the OpenAI "chat completions" format, for example OpenRouter or LM Studio.',
  },
];

export const providerInfo = (id: ProviderId): ProviderInfo => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]!;

export interface AiSettings {
  provider: ProviderId;
  /** Per provider, so switching back and forth keeps each one's model, key and address. */
  models: Partial<Record<ProviderId, string>>;
  keys: Partial<Record<ProviderId, string>>;
  urls: Partial<Record<ProviderId, string>>;
}

const KEY = 'bimline.ai.settings';
const EMPTY: AiSettings = { provider: 'anthropic', models: {}, keys: {}, urls: {} };

function load(): AiSettings {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<AiSettings>;
    const provider = PROVIDERS.some((p) => p.id === v.provider) ? (v.provider as ProviderId) : 'anthropic';
    return { provider, models: v.models ?? {}, keys: v.keys ?? {}, urls: v.urls ?? {} };
  } catch {
    return EMPTY;
  }
}

interface AiSettingsStore extends AiSettings {
  save: (next: AiSettings) => void;
}

export const useAiSettings = create<AiSettingsStore>((set) => ({
  ...load(),
  save: (next) => {
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify(next)); } catch { /* storage full or blocked: keep in memory */ }
    set(next);
  },
}));

export interface ResolvedSettings { provider: ProviderId; model: string; key: string; url: string }

export function resolved(s: AiSettings): ResolvedSettings {
  const info = providerInfo(s.provider);
  return {
    provider: s.provider,
    model: (s.models[s.provider] ?? '').trim() || info.defaultModel,
    key: (s.keys[s.provider] ?? '').trim(),
    url: ((s.urls[s.provider] ?? '').trim() || info.defaultUrl || '').replace(/\/+$/, ''),
  };
}

/** Why the AI cannot be used yet, or null when it is ready. */
export function notReady(s: ResolvedSettings): string | null {
  const info = providerInfo(s.provider);
  if (info.needsKey && !s.key) return `Add your ${info.label} key in AI Settings first.`;
  if (info.needsUrl && !/^https?:\/\//.test(s.url)) return 'Add the service address in AI Settings first.';
  if (!s.model) return 'Choose a model in AI Settings first.';
  return null;
}

export interface ChatTurn { role: 'user' | 'assistant'; content: string }

const TIMEOUT_MS = 120_000;

async function post(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new Error('The AI took too long to answer. Try again.');
    throw new Error('Could not reach the AI service. Check your internet connection (or that Ollama is running).');
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let json: unknown = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  if (!res.ok) {
    const err = json as { error?: { message?: string } | string } | null;
    const msg = typeof err?.error === 'string' ? err.error : err?.error?.message;
    if (res.status === 401 || res.status === 403) throw new Error(`The AI service refused the key (${res.status}). Check it in AI Settings.${msg ? ` ${msg}` : ''}`);
    if (res.status === 404) throw new Error(`Model or address not found (404). Check the model name in AI Settings.${msg ? ` ${msg}` : ''}`);
    if (res.status === 429) throw new Error(`Too many requests or no credit left on the account (429).${msg ? ` ${msg}` : ''}`);
    throw new Error(`The AI service answered with an error (${res.status}).${msg ? ` ${msg}` : ''}`);
  }
  return json;
}

/** Sends the conversation and returns the AI's text answer. */
export async function chat(s: ResolvedSettings, system: string, turns: ChatTurn[]): Promise<string> {
  const ready = notReady(s);
  if (ready) throw new Error(ready);
  switch (s.provider) {
    case 'anthropic': {
      const j = await post('https://api.anthropic.com/v1/messages', {
        'x-api-key': s.key,
        'anthropic-version': '2023-06-01',
        // Bimline runs on the user's own computer with the user's own key.
        'anthropic-dangerous-direct-browser-access': 'true',
      }, { model: s.model, max_tokens: 4096, system, messages: turns }) as { content?: Array<{ type: string; text?: string }> };
      return (j.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n');
    }
    case 'gemini': {
      const j = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(s.model)}:generateContent`, { 'x-goog-api-key': s.key }, {
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role === 'assistant' ? 'model' : 'user', parts: [{ text: t.content }] })),
        generationConfig: { responseMimeType: 'application/json' },
      }) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      return (j.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('\n');
    }
    case 'ollama': {
      const j = await post(`${s.url}/api/chat`, {}, {
        model: s.model, stream: false, format: 'json',
        messages: [{ role: 'system', content: system }, ...turns],
      }) as { message?: { content?: string } };
      return j.message?.content ?? '';
    }
    case 'openai':
    case 'custom': {
      const base = s.provider === 'openai' ? 'https://api.openai.com/v1' : s.url;
      const j = await post(`${base}/chat/completions`, s.key ? { authorization: `Bearer ${s.key}` } : {}, {
        model: s.model,
        messages: [{ role: 'system', content: system }, ...turns],
        ...(s.provider === 'openai' ? { response_format: { type: 'json_object' } } : {}),
      }) as { choices?: Array<{ message?: { content?: string } }> };
      return j.choices?.[0]?.message?.content ?? '';
    }
  }
}
