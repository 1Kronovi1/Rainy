const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs'), path = require('path'), crypto = require('crypto');

// SENHA PARA ATUALIZAR: cole aqui o código (64 letras e números) da sua senha.
// Vazio = atualiza sem pedir senha.
const SENHA_HASH = 'e971ec622fade86c73a5df3ae98ad4736e9d15b7a13c074dc2f98006e842e6aa';
const keyFile = () => path.join(app.getPath('userData'), 'senha-ok.txt');
function allowed(senha) {
  const hash = SENHA_HASH.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hash)) return true;
  try { if (fs.readFileSync(keyFile(), 'utf8') === hash) return true; } catch {}
  if (typeof senha !== 'string' || crypto.createHash('sha256').update('rainy:' + senha.trim()).digest('hex') !== hash) return false;
  try { fs.writeFileSync(keyFile(), hash); } catch (e) { console.error(e); }
  return true;
}

let launcher, game, state = { step: 'idle' };
autoUpdater.autoDownload = false;          // o jogador decide no botão "Atualizar"
autoUpdater.autoInstallOnAppQuit = false;

function send(next) { state = next; if (launcher && !launcher.isDestroyed()) launcher.webContents.send('update', state); }
const text = notes => (Array.isArray(notes) ? notes.map(n => n.note).join('\n') : String(notes || ''))
  .replace(/<\/(p|li|h\d)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim();

autoUpdater.on('update-available', i => send({ step: 'available', version: i.version, notes: text(i.releaseNotes) }));
autoUpdater.on('update-not-available', () => send({ step: 'latest' }));
autoUpdater.on('download-progress', p => send({ step: 'downloading', percent: Math.round(p.percent) }));
autoUpdater.on('update-downloaded', () => { send({ step: 'installing' }); setTimeout(() => autoUpdater.quitAndInstall(true, true), 1200); });
autoUpdater.on('error', e => { console.error(e); send({ step: 'error' }); });

function check() {
  if (!app.isPackaged) return send({ step: 'latest' });
  send({ step: 'checking' });
  autoUpdater.checkForUpdates().catch(() => send({ step: 'error' }));
}

// backups do save: Documentos/Rainy/Backups (fora da pasta de instalação, que muda nas atualizações)
const KEEP = 50;                           // quantos backups automáticos ficam guardados
const backupDir = () => path.join(app.getPath('documents'), 'Rainy', 'Backups');
function backup(code, tag) {
  if (typeof code !== 'string' || !code || code.length > 2e6) return false;
  try {
    const dir = backupDir(), d = new Date(), p = n => String(n).padStart(2, '0');
    const when = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
    // os feitos antes de importar/reiniciar têm outro nome e nunca são apagados
    const kind = tag === 'importar' || tag === 'reiniciar' ? `antes-de-${tag}` : 'rainy-save';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${kind}_${when}.txt`), code, 'utf8');
    const old = fs.readdirSync(dir).filter(f => /^rainy-save_.*\.txt$/.test(f)).sort().slice(0, -KEEP);
    for (const f of old) fs.unlinkSync(path.join(dir, f));
    return true;
  } catch (e) { console.error(e); return false; }
}

function makeWindow(options, file) {
  const w = new BrowserWindow({ backgroundColor: '#141a30', show: false, icon: path.join(__dirname, 'build/icon.png'), ...options });
  w.removeMenu();
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('will-navigate', (e, url) => { if (url !== w.webContents.getURL()) e.preventDefault(); });
  w.once('ready-to-show', () => w.show());
  w.loadFile(path.join(__dirname, file));
  return w;
}
function openLauncher() {
  launcher = makeWindow({ width: 760, height: 480, useContentSize: true, resizable: false, maximizable: false, title: 'Rainy',
    webPreferences: { preload: path.join(__dirname, 'preload.js') } }, 'launcher/index.html');
}
function play() {
  if (game) return game.focus();
  game = makeWindow({ width: 1280, height: 720, minWidth: 960, minHeight: 600, title: 'Rainy', webPreferences: { preload: path.join(__dirname, 'preload.js'), autoplayPolicy: 'no-user-gesture-required' } }, 'game/index.html');
  game.once('ready-to-show', () => { game.maximize(); launcher.hide(); });
  game.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') game.setFullScreen(!game.isFullScreen()); });
  game.on('closed', () => { game = null; if (launcher && !launcher.isDestroyed()) launcher.show(); });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = game || launcher; if (w) { if (w.isMinimized()) w.restore(); w.show(); w.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    ipcMain.handle('info', () => {
      let news = ''; try { news = fs.readFileSync(path.join(__dirname, 'NOVIDADES.txt'), 'utf8'); } catch {}
      return { version: app.getVersion(), news, state };
    });
    ipcMain.on('play', play);
    ipcMain.on('check', check);
    ipcMain.handle('download', (_, senha) => {
      if (!allowed(senha)) return false;
      send({ step: 'downloading', percent: 0 }); autoUpdater.downloadUpdate().catch(() => send({ step: 'error' }));
      return true;
    });
    ipcMain.handle('backup', (_, code, tag) => backup(code, tag));
    ipcMain.handle('open-backups', () => { fs.mkdirSync(backupDir(), { recursive: true }); return shell.openPath(backupDir()); });
    ipcMain.on('quit', () => app.quit());
    openLauncher();
    launcher.webContents.once('did-finish-load', check);
  });
  app.on('window-all-closed', () => app.quit());
}
