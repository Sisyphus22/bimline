import { act, panel, t } from './model.ts';
import type { RibbonTab } from './model.ts';

/** Bimline: AI tab. Works with Claude, ChatGPT, Gemini, Ollama or any OpenAI-compatible service, with the user's own key. */
export const TAB_IA: RibbonTab = {
  id: 'ia',
  label: t('IA', 'AI'),
  panels: [
    panel('ia-assistente', t('Assistente', 'Assistant'), act('aiAsk', 'large'), act('aiExplain', 'large')),
    panel('ia-config', t('Configuração', 'Setup'), act('aiSettings', 'large')),
  ],
};
