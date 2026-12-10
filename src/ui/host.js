// The bridge to the computer: Electron's preload (window.bimlineHost) in the desktop app,
// and browser fallbacks (file picker, download, localStorage) when Bimline runs as a page.

const AUTOSAVE_KEY = 'bimline.autosave';

const browserHost = {
  openFile() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.bimline';
      input.addEventListener('change', async () => {
        const file = input.files?.[0];
        resolve(file ? { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()), path: null } : null);
      });
      input.addEventListener('cancel', () => resolve(null));
      input.click();
    });
  },
  async saveFile(bytes, suggestedName) {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: suggestedName });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return suggestedName;
  },
  async autosaveWrite(text) {
    try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ text, mtime: Date.now() })); } catch { /* storage full or blocked */ }
  },
  async autosaveRead() {
    try { return JSON.parse(localStorage.getItem(AUTOSAVE_KEY)) ?? null; } catch { return null; }
  },
  async autosaveClear() {
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch { /* ignore */ }
  },
  async initialFile() { return null; },
  setTitle(title) { document.title = title; },
};

export const host = (typeof window !== 'undefined' && window.bimlineHost) ? window.bimlineHost : browserHost;
export const isDesktop = typeof window !== 'undefined' && !!window.bimlineHost;
