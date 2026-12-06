# Progression Companion — living project design

## Purpose

Provide a guitar-first chord progression workspace that can be given to a friend with a Mac. Preserve the existing interface and use a guitar-neck application icon showing correct open C-major fingering (x32010).

## Distribution decision (2026-12-05)

The user declined an Apple Developer membership or other paid service and has no Mac available for testing. Deliver a free, self-contained preview as separate native Apple Silicon and Intel ZIPs for macOS 12 or later. Each download contains the application, an Applications shortcut, and first-launch instructions. No runtime or development-tool installation is required by the recipient.

The original request for standard one-click installation cannot be fully met here: the free preview requires extraction, copying to Applications, and explicit macOS approval because it has no Developer ID signature or notarization. Do not represent it as Mac-tested, notarized, a DMG, or a literal one-click installer. No paid services or paid Apple credential setup is authorized. Subsequent authorization for a dedicated public GitHub repository is recorded below.

## Runtime and behavior

- Electron 43.4.1 with sandboxed renderer, context isolation, and no renderer Node integration.
- Local bundled HTML, JavaScript, styles, and icon; startup and music generation work offline.
- Recipe-based suggestions depend on key, target section, direction, and contrast. There is no external AI service or analysis of the supplied progression for generating new recipes.
- Transposition, section acceptance, per-occurrence guitar voicings, synthesized audio, optional MIDI capture and output.
- Chord diagrams and playback agree with their printed triad quality. Selected voicings honor the chosen MIDI output and channel.
- Session-only song state; persistence and audio/MIDI export are outside this packaging phase.

## Verification and release boundary

Run existing logic tests and verify every offered guitar shape. Use an isolated desktop harness against source and packaged files to check offline initialization, controls, generated audio samples, and simulated MIDI. Inspect both ZIPs for CPU architecture, version, minimum macOS version, executable modes, framework symlinks, bundled files, current icon, and embedded executable code-page hashes where present. Generate SHA-256 checksums for shareable downloads.

Actual macOS Gatekeeper approval, Finder extraction, native launch, audible output, physical MIDI, and OS-version compatibility remain unverified until checked on a Mac. Finish this phase with a read-only as-built audit and preserve findings without fixing them during that audit.

## Native Mac CI follow-up (2026-12-05)

The user authorized GitHub testing and clarified that standard runners are free when the repository is public. Publish this app's source, build assets and tests in a dedicated public `pbleic/progression-companion` repository. Exclude dependencies, built artifacts, credentials and unrelated workspace content.

Use only manual workflow dispatch and standard `macos-15` Apple Silicon / `macos-15-intel` Intel runners. A job-level public-repository condition prevents allocating a potentially billable private runner. Use minimal read permissions, pinned GitHub actions, bounded job duration and short artifact retention.

Native jobs run logic and source-desktop tests, build a DMG with free ad-hoc local signing (no Developer ID, no notarization), verify signatures, create the sharing ZIP, extract it with Apple's `ditto`, mount the DMG, copy the app out, and run the shared desktop/regression scenarios against both extracted native executables through a temporary localhost debugger. This tests native startup, app controls and generated audio samples; downloaded-file Gatekeeper approval, physical audio and MIDI remain separate unverified checks. Retain test JSON and download checksums with workflow artifacts. Do not claim native checks passed until the workflow actually succeeds.

## Public browser app and copyright (2026-12-05)

The user explicitly authorized publishing the browser version on free GitHub Pages. Publish only the static entry page, styles, app JavaScript, guitar-neck PNG and copyright notice through a pinned-action Pages workflow. Keep one source of app behavior shared with desktop builds. Use the project URL `https://pbleic.github.io/progression-companion/`. No backend, account, analytics, subscription or persistence is added. Verify actual deployed browser behavior and asset loading before claiming the site is live.

At the user's request, add "© 2026 Paul Bleicher. All Rights Reserved." in the footer and repository/package copyright notice. Do not apply MIT or another open-source license. Third-party licenses remain intact.

## Extended chords and genre starters (1.1.0)

The user reported the triad-only limitation and requested sevenths, ninths, augmented/diminished and other chords, plus the earlier genre seed feature with a broader selection than rock, jazz, country and folk.

Use one shared local chord model for symbol validation, root/bass transposition, synthesized/MIDI playback, source-chord editing and guitar diagrams. Bundle the pinned Tonal dictionary locally; no CDN, account or network service is needed at runtime. Cover common triads, sixths, seventh/ninth/11th/13th families, augmented/diminished/half-diminished, suspensions, added and altered tones, power chords and slash bass. Retain standard aliases including Unicode accidentals and half-diminished notation. Unrecognized symbols must remain visible and must never silently play as a basic triad. Preserve comma-separated alterations inside parentheses, minor-minus notation and 6/9 symbols when splitting progressions.

Full-chord playback includes the dictionary's chord tones and explicit slash bass. Guitar diagrams use standard tuning, at most four fingers and a four-fret window; extended chords may use labelled shell voicings omitting the root or perfect fifth while preserving defining tones and explicit bass. If no comfortable shape is found, show that limitation and retain full-chord playback. Published library shapes replace the previous open/movable triad and generated extended-shape implementations; see the standard-fingering decision below.

Restore 30 editable harmonic starters across 13 groups: rock, pop, jazz, blues, country, folk, funk, soul/R&B, gospel, bossa/Latin, reggae/ska, classical and modal. Include the former jazz turnaround, 12-bar/quick-change/minor/eight-bar/jazz blues, Dorian and Mixolydian patterns. Load verse and chorus in the selected key and preserve all 12 bars. Loading a starter intentionally replaces the current verse/chorus and resets the bridge; it is an explicit button action. These are harmonic charts, not genre-specific recorded accompaniment.

Provide chord-color choices (match the existing song, triads, sevenths, ninths, extended), clickable source chords, and per-occurrence editing with any recognized symbol. Preserve the AB-001 fix: new unaccepted ideas/variations cannot mutate an already accepted arrangement. Keep copyright © 2026 Paul Bleicher, All Rights Reserved; Tonal retains its included MIT notice.

Verify chord tones independently for 36 named families in 12 keys, full playback and guitar pitch coverage, slash bass, transposition, notation aliases, invalid input, extended MIDI detection, every starter and the 12-bar boundary. Exercise the shared desktop scenarios on Linux and both native Mac architectures, and touch interactions at narrow browser widths. Validate on a branch before updating the published Pages app and Mac downloads.


## Standard guitar fingerings (2026-12-06)

The user reported poor guitar fingerings, especially sevenths, and selected the free MIT-licensed tombatossals/chords-db library. Bundle its 3,283 published guitar positions (828 chord entries) locally, pinned to upstream revision `df06fa7b425cf5fd29485ff6591236b3557e3fac`, retaining its license. No runtime download is required. This supersedes the generated guitar-shape search and copied/transposed triad templates.

Match chord definitions by root and interval pitch classes, including enharmonic roots and spelling aliases. Keep explicit slash bass correct. Convert relative library frets to actual frets, preserve finger assignments, and show finger numbers and barre markings. Prefer low positions, retaining published order for ties so conventional open sevenths appear first. Validate every offered shape against the chord's notes, allowed shell omissions, fret span and finger assignments; reject inconsistent library entries.

Offer only published library positions. If none passes validation, explain that no standard library fingering is available and keep complete chord playback and editing usable. Dictionary symbol support does not imply fingering coverage. Include the library and license in Pages and desktop packages and package verification. Existing browser deployment and Mac downloads are unchanged until separately built/published from these changes.


### Guitar panel layout correction (2026-12-06)

Place the chord description and two-line finger guide in a full-width header with a divider above the diagrams. Keep the diagram area flexible with a zero minimum width; place the editor beside it on wide screens and below on smaller screens. The guide must not occupy its own grid column or squeeze the diagrams. Verify the populated panel visually on phone, tablet and desktop before publishing.
