// Bimline desktop shell: one window showing the app page, plus file dialogs, project files and
// the autosave file (userData/autosave.json) through IPC. The page talks to it via preload.js.

const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const FILTERS = [{ name: 'Bimline project (*.bimline)', extensions: ['bimline'] }];
let win = null;
let pendingFile = null; // a .bimline the app was opened with
let closing = false;

const autosaveFile = () => path.join(app.getPath('userData'), 'autosave.json');

function writeAtomic(file, data) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

function readProject(filePath) {
  const bytes = fs.readFileSync(filePath);
  return { name: path.basename(filePath), bytes: new Uint8Array(bytes), path: filePath };
}

const fileArg = (argv) => argv.slice(1).find((a) => a.toLowerCase().endsWith('.bimline') && fs.existsSync(a)) ?? null;
pendingFile = fileArg(process.argv);
app.on('open-file', (e, filePath) => { e.preventDefault(); pendingFile = filePath; }); // macOS

ipcMain.handle('open-file', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Open project', filters: FILTERS, properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  return readProject(r.filePaths[0]);
});

ipcMain.handle('save-file', async (e, bytes, suggestedName, filePath) => {
  let target = filePath;
  if (!target) {
    const r = await dialog.showSaveDialog(win, {
      title: 'Save project', filters: FILTERS,
      defaultPath: path.join(app.getPath('documents'), suggestedName || 'Untitled Project.bimline'),
    });
    if (r.canceled || !r.filePath) return null;
    target = r.filePath.toLowerCase().endsWith('.bimline') ? r.filePath : `${r.filePath}.bimline`;
  }
  writeAtomic(target, Buffer.from(bytes));
  return target;
});

ipcMain.handle('autosave-write', (e, text) => { writeAtomic(autosaveFile(), String(text)); });
ipcMain.handle('autosave-read', () => {
  const f = autosaveFile();
  if (!fs.existsSync(f)) return null;
  return { text: fs.readFileSync(f, 'utf8'), mtime: fs.statSync(f).mtimeMs };
});
ipcMain.handle('autosave-clear', () => { fs.rmSync(autosaveFile(), { force: true }); });
ipcMain.handle('initial-file', () => {
  const f = pendingFile;
  pendingFile = null;
  try { return f ? readProject(f) : null; } catch { return null; }
});
ipcMain.handle('close-now', () => { closing = true; win?.close(); });

function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1000, minHeight: 700,
    title: 'Bimline',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#F4F4F4',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  // let the page write its autosave before the window goes (at most 2 s)
  win.on('close', (e) => {
    if (closing) return;
    e.preventDefault();
    win.webContents.send('before-close');
    setTimeout(() => { closing = true; win?.close(); }, 2000);
  });
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  } else {
    Menu.setApplicationMenu(null);
  }
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) { closing = false; createWindow(); } });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
