// File menu (New, Open…, Save, Save As…), autosave every 30 s after a change and on blur,
// and the "Recover unsaved project" banner.
import { openZip, saveZip, serialize, deserialize } from '../model/file.js';
import { host } from './host.js';

export const AUTOSAVE_DELAY = 30000;

/** Opens bytes into the app. On failure the current project stays and the status says why. */
export async function openInto(app, bytes, name, path = null) {
  try {
    const model = await openZip(bytes);
    app.setModel(model, { name: name.replace(/\.bimline$/i, ''), path });
    app.ctx.status(`Opened ${name}`);
    return true;
  } catch (e) {
    app.ctx.status(`Could not open ${name}: ${e.message}`);
    return false;
  }
}

export class FileMenu {
  constructor(app) {
    this.app = app;
    this.timer = null;
    this.menu = null;
    window.addEventListener('blur', () => this.autosave());
    // desktop: write the autosave before the window closes
    host.onBeforeClose?.(async () => {
      try { await this.autosave(); } finally { host.closeNow(); }
    });
  }

  /** Called on every model change. */
  changed() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.autosave(), AUTOSAVE_DELAY);
  }

  async autosave() {
    clearTimeout(this.timer);
    const { app } = this;
    if (!app.dirty) return;
    await host.autosaveWrite(JSON.stringify({ name: app.projectName, path: app.projectPath, model: serialize(app.model) }));
  }

  async newProject() {
    this.close();
    this.app.setModel(null, { name: 'Untitled Project', path: null });
    await host.autosaveClear();
    this.app.ctx.status('New project');
  }

  async open() {
    this.close();
    const file = await host.openFile();
    if (!file) return;
    if (await openInto(this.app, file.bytes, file.name, file.path ?? null)) await host.autosaveClear();
  }

  async save(as = false) {
    this.close();
    const { app } = this;
    const bytes = await saveZip(app.model);
    const path = await host.saveFile(bytes, `${app.projectName}.bimline`, as ? null : app.projectPath);
    if (!path) return;
    app.markSaved(path);
    await host.autosaveClear();
    app.ctx.status(`Saved ${app.projectName}.bimline`);
  }

  /** On start: offer to recover an autosave newer than the last save. */
  async offerRecovery() {
    const saved = await host.autosaveRead();
    if (!saved?.text) return;
    let data;
    try { data = JSON.parse(saved.text); deserialize(data.model); } catch { await host.autosaveClear(); return; }
    const when = new Date(saved.mtime).toLocaleString();
    const bar = document.createElement('div');
    bar.className = 'recover-banner';
    const text = document.createElement('span');
    text.textContent = `Recover unsaved project “${data.name ?? 'Untitled Project'}” from ${when}?`;
    const yes = Object.assign(document.createElement('button'), { textContent: 'Recover', className: 'primary' });
    const no = Object.assign(document.createElement('button'), { textContent: 'Discard' });
    yes.addEventListener('click', () => {
      this.app.setModel(deserialize(data.model), { name: data.name ?? 'Untitled Project', path: data.path ?? null, dirty: true });
      this.app.ctx.status('Recovered the unsaved project — save it to keep it');
      bar.remove();
    });
    no.addEventListener('click', async () => { await host.autosaveClear(); bar.remove(); });
    bar.append(text, yes, no);
    document.getElementById('main').prepend(bar);
  }

  toggle(anchor) {
    if (this.menu) { this.close(); return; }
    const menu = document.createElement('div');
    menu.className = 'file-menu';
    const items = [
      ['New', 'Ctrl+N', () => this.newProject()],
      ['Open…', 'Ctrl+O', () => this.open()],
      ['Save', 'Ctrl+S', () => this.save()],
      ['Save As…', 'Ctrl+Shift+S', () => this.save(true)],
    ];
    for (const [label, keys, run] of items) {
      const b = document.createElement('button');
      b.innerHTML = `<span></span><kbd></kbd>`;
      b.firstChild.textContent = label;
      b.lastChild.textContent = keys;
      b.addEventListener('click', run);
      menu.append(b);
    }
    const r = anchor.getBoundingClientRect();
    menu.style.left = `${r.left}px`;
    menu.style.top = `${r.bottom}px`;
    document.body.append(menu);
    this.menu = menu;
    setTimeout(() => {
      this.outside = (e) => { if (!menu.contains(e.target) && e.target !== anchor) this.close(); };
      window.addEventListener('pointerdown', this.outside);
    });
  }

  close() {
    this.menu?.remove();
    this.menu = null;
    if (this.outside) window.removeEventListener('pointerdown', this.outside);
    this.outside = null;
  }
}
