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
