# Building the free Mac preview

Use Node 22.12 or later, then run:

```bash
npm ci
npm run build:music
npm test
npm run build:mac:preview
python3 package-for-friend.py
```

The preview build creates separate Apple Silicon and Intel ZIPs. It can run on Linux, includes Electron 43.4.1, and requires no Apple account. `package-for-friend.py` verifies the bundles and creates shareable ZIPs in `dist/Share-with-friend-1.1.0/`, with installation instructions and an Applications shortcut inside each download. Python is needed only by the packager, never the recipient.

`npm run build:mac` remains available on a Mac for a universal DMG/ZIP. It requires macOS tools and produces an unsigned, unnotarized preview with the current configuration. This project does not provide a signed installer or a paid build service.

## Desktop checks

On Linux with Xvfb installed:

```bash
xvfb-run -a node_modules/electron/dist/electron --ozone-platform=x11 test-desktop.cjs
```

Pass an `app.asar` path as the final argument to test actual Mac application files with the Linux runtime. The harness uses a fresh temporary profile, blocks HTTP/HTTPS requests, and tests the production window configuration. It verifies synthesized audio samples and mocked MIDI devices, not physical audio or Mac hardware.

## Mac checks still required

On a Mac running macOS 12 or later, download the matching ZIP through the intended delivery method, extract it with Finder, copy the app to Applications, and exercise first-launch approval. Confirm the neck icon, generation, transposition, choosing a progression, audible playback, quit/reopen, and any physical MIDI device the recipient will use. Successful Linux tests do not establish that these macOS checks passed.

## Free native Mac workflow

The public GitHub repository has a manually dispatched **Native Mac build and test** workflow. It runs on standard Intel and Apple Silicon Macs and refuses to allocate jobs in a private repository. No Apple Developer account is required.

Each job builds a DMG with an ad-hoc local signature, verifies it using `codesign`, prepares a ZIP, extracts the ZIP with `ditto`, mounts and copies the DMG app, and runs `test-native.mjs` against both native executables. The shared renderer checks are reused with `test-desktop.cjs` through `desktop-scenarios.cjs`. Artifacts include ZIP, DMG, instructions, native test JSON and checksums; retention is three days.

Run the native executable checks manually on a Mac with Node 22:

```bash
node test-native.mjs '/path/to/Progression Companion.app'
```

Tests use a fresh temporary profile and local debugging endpoint, then terminate the test instance. They do not establish Gatekeeper acceptance after internet download, physical speaker output, or hardware MIDI compatibility.

The Tonal dictionary is bundled into `vendor/tonal.js` using pinned development dependencies. Run `npm run build:music` after changing `music-library.mjs`; commit the generated bundle and keep the included MIT notice. Pages publishes `chords.js`, `presets.js` and the vendor bundle along with the app. Mac packaging verifies that these same files are present in ASAR.
