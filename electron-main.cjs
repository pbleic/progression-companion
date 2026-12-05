const {app, BrowserWindow, session, shell} = require('electron');
const path = require('path');

app.setName('Progression Companion');
if (process.platform === 'linux') {
  app.setDesktopName('com.progressioncompanion.app.desktop');
  app.commandLine.appendSwitch('class', 'com.progressioncompanion.app');
}

app.commandLine.appendSwitch('enable-features', 'WebMidi');

function createWindow() {
  const window = new BrowserWindow({
    title: 'Progression Companion',
    icon: path.join(__dirname, 'build', 'progression-neck.png'),
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 700,
    backgroundColor: '#f2f0e8',
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(({url}) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return {action: 'deny'};
  });
  window.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  const allowMidi = (_webContents, permission, callback) => callback(permission === 'midi' || permission === 'midiSysex');
  session.defaultSession.setPermissionRequestHandler(allowMidi);
  session.defaultSession.setPermissionCheckHandler((_webContents, permission) => permission === 'midi' || permission === 'midiSysex');
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
