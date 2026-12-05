// Run with Electron. Optional argument: a packaged app.asar to test its actual files.
const {app, BrowserWindow, session} = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const {runDesktopChecks, runArrangementChecks, runExtendedChecks, appSourceForInspection} = require('./desktop-scenarios.cjs');
const archive = process.argv.find(arg => arg.endsWith('.asar'));
const root = archive ? path.resolve(archive) : __dirname;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'progression-smoke-'));
app.setPath('userData', profile);
const errors = [];
app.on('web-contents-created', (_event, contents) => {
  contents.on('console-message', (event) => {
    if (event.level === 'error') errors.push(event.message);
  });
  contents.on('did-fail-load', (_event, code, description) => errors.push(`${code}: ${description}`));
});
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({urls: ['http://*/*', 'https://*/*']}, (details, callback) => {
    errors.push(`Unexpected network request: ${details.url}`);
    callback({cancel: true});
  });
});
require(path.join(root, 'electron-main.cjs'));
const deadline = setTimeout(() => { console.error('Desktop smoke test timed out'); app.exit(1); }, 45000);
app.whenReady().then(async () => {
  try {
    const window = BrowserWindow.getAllWindows()[0];
    if (window.webContents.isLoading()) await new Promise(resolve => window.webContents.once('did-finish-load', resolve));
    const result = await window.webContents.executeJavaScript(`(${runDesktopChecks.toString()})()`, true);
    // Inspect stored arrangements while exercising the production UI handlers.
    // The export is appended in memory only; packaged application code is unchanged.
    const source = appSourceForInspection(fs.readFileSync(path.join(root, 'app.js'), 'utf8'), window.webContents.getURL());
    const moduleURL = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
    const arrangementChecks = await window.webContents.executeJavaScript(`(${runArrangementChecks.toString()})(${JSON.stringify(moduleURL)})`, true);
    const extendedChecks = await window.webContents.executeJavaScript(`(${runExtendedChecks.toString()})(${JSON.stringify(moduleURL)})`, true);
    result.push(...extendedChecks);
    if (errors.length) throw new Error(errors.join('\n'));
    result.push(...arrangementChecks);
    console.log(JSON.stringify({root, checks: result, count: result.length}, null, 2));
    clearTimeout(deadline); app.exit(0);
  } catch (error) {
    console.error(error.stack); clearTimeout(deadline); app.exit(1);
  }
});
