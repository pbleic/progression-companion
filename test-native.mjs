// Exercise the real packaged executable over its temporary localhost debugger.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {setTimeout as pause} from 'node:timers/promises';
const require = createRequire(import.meta.url);
const {runDesktopChecks, runArrangementChecks, runExtendedChecks, appSourceForInspection} = require('./desktop-scenarios.cjs');
const asar = require('@electron/asar');
const bundle = process.argv[2] && path.resolve(process.argv[2]);
assert(bundle?.endsWith('.app'), 'Usage: node test-native.mjs /path/to/Progression Companion.app');
assert.equal(process.platform, 'darwin', 'This test must run on macOS');
const metadata = await readFile(path.join(bundle, 'Contents/Info.plist'), 'utf8');
assert(metadata.includes('Progression Companion'));
const profile = await mkdtemp(path.join(os.tmpdir(), 'progression-native-'));
const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
await new Promise(resolve => server.close(resolve));
let output = '', exited = false, socket;
const child = spawn(path.join(bundle, 'Contents/MacOS/Progression Companion'), [
  `--remote-debugging-port=${port}`, '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`, '--mute-audio'
], {stdio: ['ignore', 'pipe', 'pipe']});
child.stdout.on('data', data => output += data);
child.stderr.on('data', data => output += data);
child.on('exit', () => { exited = true; });
child.on('error', error => { output += error.stack; exited = true; });
const watchdog = setTimeout(() => { child.kill('SIGKILL'); process.exitCode = 1; }, 90000);
try {
  let target;
  for (let i = 0; i < 120; i++) {
    if (exited) throw Error('Packaged executable exited before its window opened:\n' + output);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      target = (await response.json()).find(item => item.type === 'page' && item.url.includes('index.html'));
      if (target) break;
    } catch {}
    await pause(250);
  }
  assert(target, 'Packaged app did not expose its loaded window:\n' + output);
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, {once: true}); socket.addEventListener('error', reject, {once: true}); });
  let nextId = 0;
  const pending = new Map();
  const errors = [];
  socket.addEventListener('message', event => {
    const message = JSON.parse(String(event.data));
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
    const request = pending.get(message.id);
    if (request) { clearTimeout(request.timer); pending.delete(message.id); message.error ? request.reject(Error(JSON.stringify(message.error))) : request.resolve(message.result); }
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`Debugger timeout: ${method}`)); }, 15000);
    pending.set(id, {resolve, reject, timer});
    socket.send(JSON.stringify({id, method, params}));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true, userGesture: true});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  await call('Runtime.enable');
  await call('Network.enable');
  await call('Network.setBlockedURLs', {urls: ['http://*', 'https://*']});
  for (let i = 0; i < 50; i++) {
    if (await evaluate("document.querySelectorAll('.idea-card').length === 3")) break;
    await pause(100);
  }
  const checks = await evaluate(`(${runDesktopChecks.toString()})()`);
  const source = appSourceForInspection(asar.extractFile(path.join(bundle, 'Contents/Resources/app.asar'), 'app.js').toString(), target.url);
  const url = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
  checks.push(...await evaluate(`(${runArrangementChecks.toString()})(${JSON.stringify(url)})`));
  checks.push(...await evaluate(`(${runExtendedChecks.toString()})(${JSON.stringify(url)})`));
  assert.deepEqual(errors, [], 'Renderer exceptions');
  const result = {platform: process.platform, architecture: process.arch, bundle, checks, count: checks.length,
    native_executable_launch: 'PASS', gatekeeper_download_approval: 'NOT TESTED', physical_audio_and_midi: 'NOT TESTED'};
  console.log(JSON.stringify(result, null, 2));
  if (process.env.NATIVE_TEST_REPORT) await writeFile(process.env.NATIVE_TEST_REPORT, JSON.stringify(result, null, 2) + '\n');
} finally {
  clearTimeout(watchdog);
  socket?.close();
  child.kill('SIGTERM');
  if (!exited) await Promise.race([new Promise(resolve => child.once('exit', resolve)), pause(3000)]);
  if (!exited) child.kill('SIGKILL');
}
