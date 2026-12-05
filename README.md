# Progression Companion

A guitar-first songwriting workspace for exploring chord progression ideas, transposing sections, and choosing guitar voicings. Suggestions use preset harmonic recipes selected by key, section, direction, and contrast. Song sketches are session-only.

## Mac download

See `INSTALL-MAC.md`. The free 1.0.1 preview includes the entire runtime for macOS 12 or later, in separate Apple Silicon and Intel ZIPs. No Node or Python is needed by the recipient. It has no Developer ID signature or notarization, so first launch requires macOS security approval. Actual Mac installation has not yet been tested.

## Run from source

Run `npm test`, then `npm run app` for the Electron desktop application. For the browser version, run `npm start` and open http://localhost:8001.

MIDI input recognizes major, minor, and diminished triads; output sends selected guitar voicings to a MIDI instrument. Built-in audio works without MIDI. Browser MIDI requires a supporting browser such as Chrome or Edge. The desktop version includes its own browser engine.

See `BUILD-ON-MAC.md` for packaging and verification commands.

## Native Mac verification

The manually dispatched GitHub workflow builds and tests Intel and Apple Silicon applications on standard Mac runners. Its jobs run only in a public repository to keep runner use free. Download artifacts and native test results from the workflow run; see `BUILD-ON-MAC.md`. No Developer ID signing or notarization is used.

## Browser app

Use https://pbleic.github.io/progression-companion/ in a modern browser. The chord tools and synthesized sound need no installation. MIDI requires a supporting browser and device permissions. Song changes last only for the current session.

## Copyright

Copyright © 2026 Paul Bleicher. All Rights Reserved. Third-party components retain their own license terms.
