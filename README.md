# Progression Companion

A guitar-first songwriting workspace for exploring chord progression ideas, transposing sections, and choosing guitar voicings. Suggestions use preset harmonic recipes selected by key, section, direction, and contrast. Song sketches are session-only.

## Mac download

See `INSTALL-MAC.md`. The free 1.1.0 preview includes the entire runtime for macOS 12 or later, in separate Apple Silicon and Intel ZIPs. No Node or Python is needed by the recipient. It has no Developer ID signature or notarization, so first launch requires macOS security approval. Native startup and extracted DMG/ZIP applications are checked on hosted Intel and Apple Silicon Macs; downloaded-file Gatekeeper approval and physical audio/MIDI remain hands-on checks.

## Run from source

Run `npm test`, then `npm run app` for the Electron desktop application. For the browser version, run `npm start` and open http://localhost:8001.

MIDI input recognizes triads, sevenths and extended chords; output sends selected guitar voicings to a MIDI instrument. Built-in audio works without MIDI. Browser MIDI requires a supporting browser such as Chrome or Edge. The desktop version includes its own browser engine.

See `BUILD-ON-MAC.md` for packaging and verification commands.

## Native Mac verification

The manually dispatched GitHub workflow builds and tests Intel and Apple Silicon applications on standard Mac runners. Its jobs run only in a public repository to keep runner use free. Download artifacts and native test results from the workflow run; see `BUILD-ON-MAC.md`. No Developer ID signing or notarization is used.

## Browser app

Use https://pbleic.github.io/progression-companion/ in a modern browser. The chord tools and synthesized sound need no installation. MIDI requires a supporting browser and device permissions. Song changes last only for the current session.

## Copyright

Copyright © 2026 Paul Bleicher. All Rights Reserved. Third-party components retain their own license terms.

## Chords and starters

Choose a starter from 30 charts across rock, pop, jazz, blues, country, folk, funk, soul/R&B, gospel, bossa/Latin, reggae/ska, classical and modal styles. Load it in your selected key, then edit either section. Full 12-bar charts are retained.

Chord input supports common sixths, sevenths, ninths, 11ths/13ths, augmented and diminished families, suspended/add/altered chords, power chords and slash bass. Examples: `Cmaj7 Dm9 G7b9 C/E`, `Caug Bdim7 Am7b5`, `C6/9`. Symbols outside the dictionary are flagged rather than reduced to triads.

Tap a chord in the song map to inspect or replace that occurrence. Choose chord color for generated ideas. Full-chord playback keeps the complete extension; a guitar shape may omit the root or perfect fifth, with omissions labelled. Chord definitions use the locally bundled Tonal dictionary; its MIT notice is in `vendor/TONAL-LICENSE.txt`.


Guitar diagrams use the free [chords-db library](https://github.com/tombatossals/chords-db) of 3,283 published positions, bundled for offline use. Familiar low-position shapes appear first, with finger numbers (1 index, 2 middle, 3 ring, 4 little finger) and barre markings. Invalid entries are filtered against the chord notes and fingering constraints. Chords without a validated library position show an unavailable-fingering message while full-chord playback remains available. Attribution and the pinned source revision accompany `vendor/chords-db.js`; the MIT license is in `vendor/CHORDS-DB-LICENSE.txt`.
