---
id: 0010
boundary: engine
paths:
  - systems/devpulse-engine/src/platform/services/devforge.rs
  - systems/devpulse-engine/src/platform/services/manifest.rs
  - config/platform/services/
  - interfaces/desktop/src-tauri/src/commands/devforge/
  - interfaces/desktop/src-tauri/resources/devforge/
  - interfaces/desktop/src/lib/domains/app/devforge/
  - xtask/src/commands/fetch_devforge.rs
touches: [desktop-tauri, desktop-devforge, desktop-layouts, desktop-devtools, xtask, config, kernel-clyffy]
status: draft
owner: jesse
created: 2026-11-11
updated: 2026-11-12
supersedes: []
specs:
  - docs/wardenclyffe/clyffy-mcp-server-spec.md
  - .plan/0004-engine--wire-contextual-guidance.md
  - .plan/0007-engine--replace-inprocess-inference-with-runtimes.md
---

# DevForge: a guided editor where the operator learns by watching the AI work

## Goal

Opening DevForge feels inviting and fast. The operator gets the real VS Code
editor, terminal and debugger with nothing to install. A scripted, guided
flow (MCPL, plan 0004 Part D) walks them through the work. When the AI makes
a change, DevForge shows it as it happens: a plain-language line saying what
changed and why, and one click away the real code, diff, command and output.
The operator learns without studying, and can take over at any step. Every
setting comes from configuration. DevForge and the other services appear in
correctly named groups with their real state.

## Owner direction

- 2026-10-09: the existing DevForge release is rejected ("useless").
- 2026-10-10: DevForge is a prebuilt open-source VS Code used as the editor
  engine, with a Svelte UI on top that lowers the barrier to entry.
- 2026-10-19: VS Code runs as a subprocess; DevPulse is the UI over
  supervised subprocesses.
- 2026-11-11: "properly fully configurable, fixing existing code to align to
  this and being grouped and showing proper services."
- 2026-11-12: "DevForge has to be truly lowering the barrier of entry and UI
  guided experience that is inviting fast and optimized … heavy UI and guided
  scripted events that are fluid and give a natural feel … allows them to
  passively learn while the changes are made by the AI with UI and machine
  code helping to make it all clear and transparent." On forks: "I have
  several forks of this I need to clearly clean up but if that is my best
  option okay."

## Where the editor comes from (verified 2026-11-12)

A fork is not the best option. Evidence:

- `EonsofStupid/vscode` (fork of `microsoft/vscode`): 0 commits ahead,
  23,198 behind, last push 2026-04-15. Nothing of the owner's is in it.
- **VSCodium** (MIT-licensed builds of the VS Code source) publishes the web
  server build (`reh-web`) every release for `win32-x64`, `linux-x64`,
  `darwin-arm64` and `darwin-x64`, each with a `.sha256` file. Latest:
  `1.143.17232`, 2026-10-28.
- Microsoft's own VS Code server builds carry Microsoft's product licence and
  cannot be redistributed; VSCodium's can.
- This is the runtime rule already in force (plan 0007): fetch the upstream
  prebuilt build when one exists; build it ourselves only when none exists
  (moshi).

Consequence: extensions come from **Open VSX** (VSCodium's default). The
Microsoft Marketplace terms limit it to Microsoft products, so Microsoft-only
extensions (Pylance, C# Dev Kit, Remote, Copilot) are unavailable. A fork or
sub repo becomes worth it only if the workbench itself must be patched; that
would be its own plan.

The guided experience needs no patched editor. It is built from four parts
VS Code supports on a stock build:

1. **The DevPulse frame (Svelte):** the editor sits inside a DevPulse page
   with Clyffy's guide rail, the narration and the step controls around it.
2. **Editor presets:** settings files shipped as config. "Guided" is a
   simplified layout with fewer panels, larger type and the DevPulse
   walkthrough open. "Full" is stock VS Code. They follow the layman/advanced
   split used everywhere else.
3. **The DevPulse extension:** it uses VS Code's extension API. Walkthroughs
   are VS Code's own guided onboarding. Decorations highlight changed code.
   `revealRange` scrolls to it. The terminal's shell integration captures each
   command and its output. Commands run allow-listed actions.
4. **MCPL scenarios** (plan 0004 Part D) drive the steps; the record of each
   step is the operator's learning history.

## Context — existing code (verified 2026-11-11)

- **Supervisor (kept):** `systems/devpulse-engine/src/platform/services/devforge.rs`
  (609 lines) starts the editor's web server (`node out/server-main.js` with
  `--host`, `--port`, `--connection-token`, `--user-data-dir`,
  `--extensions-dir`), lazily from `Platform::ensure_devforge_started`
  (`platform/mod.rs:1046`).
- **Artifact source (rejected):** `resources/devforge/manifest.json` pins
  `EonsofStupid/devforge` v1.112.0; `cargo xtask fetch-devforge` downloads it.
  The `win32-x64` folder is absent on this machine, so DevForge cannot launch
  here today.
- **Path derivation (wrong):** `resolve_devforge_server_dir`
  (`services/devforge.rs:441`) derives the repo root from `CARGO_MANIFEST_DIR`
  in debug builds. Paths must come from config, relative to `.userdata`.
- **Config:** `config/platform/services/system/devforge.toml` holds mode,
  host, port, directories, timeouts, and a hardcoded `update_channel_url`.
  `config/platform/build/repos.toml` has a `code_oss` entry pointing at the
  unmodified fork.
- **Duplicates restored in plan 0009, not compiled:** desktop
  `commands/devforge/{bootstrap.rs, sidecar.rs}` and engine
  `platform/boot/devforge.rs`.
- **Service groups (hardcoded):** `ServiceGroup` in `services/manifest.rs:45`,
  four groups; DevForge, Ollama and AgentHub all in `system`; Clyffy's MCP
  server is not a manifest entry.
- **UI:** `domains/app/devforge/` (dashboard, state, service); the DevForge
  window loads the editor's URL directly (plan 0008 R8).

## Non-goals

- No VS Code source in this repo; no fork patched for now.
- MCPL itself (plan 0004 Part D); this plan provides the editor half.
- The frame's visual presets (plan 0006 owns ColdLight presets).
- Deleting the restored duplicates or the `code_oss` entry: each stays until
  absorbed or proven covered, then is removed only with the owner's OK.

## Phases

Each phase touches at most 5 files and is verified before the next is
approved.

### Part A — The editor runs, from config, and shows as a service

| # | Outcome | Files | Check |
| --- | --- | --- | --- |
| A1 | Source from config: `[services.system.devforge.source]` (repository, tag, asset pattern per platform, digest suffix) replaces the hardcoded channel URL and the rejected pin; `fetch-devforge` reads it, verifies the `.sha256`, extracts the `.tar.gz` | `devforge.toml`, `config/loader.rs`, `xtask/src/commands/fetch_devforge.rs`, `fetch_devforge/tests.rs`, `resources/devforge/manifest.json` | `cargo xtask fetch-devforge` on Windows → `out/server-main.js` present, digest verified |
| A2 | Paths from config: the server directory is read from config relative to `.userdata`; the `CARGO_MANIFEST_DIR` branch is removed | `services/devforge.rs`, `config/loader.rs`, `config/mod.rs` | `run-dev` → Launch DevForge opens VSCodium's editor |
| A3 | Restored duplicates reconciled against the live supervisor; anything missing absorbed; each recorded in `SOURCES.tsv` with digest and note | `services/devforge.rs`, `SOURCES.tsv`, plan 0009 log | `restore_history.py --check` passes; list for owner OK before any delete |
| A4 | Service groups are data: `groups.toml` (id, layman label, advanced label, order) and a `group =` key per service; generated TS follows | `config/platform/services/groups.toml`, `services/system/*.toml`, `services/manifest.rs`, `config/loader.rs`, TS generator | unknown group fails config load; status bar shows the groups |
| A5 | Proper services shown: Clyffy's MCP server is a manifest entry; DevForge publishes its state (absent / fetching / starting / running / failed) on the signal fabric; status bar and services devtool render it | `services/manifest.rs`, `services/devforge.rs`, `signals/variants.rs`, `StatusBar.svelte`, devtool page | stopping DevForge updates the status bar within one signal |

### Part B — The guided experience

| # | Outcome | Files | Check |
| --- | --- | --- | --- |
| B1 | The editor inside the DevPulse frame: decide iframe vs Tauri child webview by a measured spike (load time, keyboard focus, clipboard, CSP); the frame has the guide rail and narration slots | `domains/app/devforge/feature/`, DevForge route, `commands/devforge/window.rs` | screenshot: editor and guide rail together; typing and copy/paste work |
| B2 | Editor presets "Guided" and "Full" as shipped config, written into the editor's user data at start; operator switches from the frame | `config/platform/services/devforge/presets/{guided,full}.json`, `services/devforge.rs`, `devforge.toml` | switching changes the layout without a restart; overrides survive |
| B3 | DevPulse extension: shipped in `extensions_dir`, installable into the operator's own VS Code; connects to the engine on loopback with a token; registers Clyffy's MCP server; contributes the DevPulse walkthrough | extension package (decision 2), `devforge.toml` | in DevForge and in a stock VS Code: walkthrough opens; Clyffy listed as an MCP server |
| B4 | The AI's work made visible: each MCPL editor action opens the file, scrolls to and highlights the changed lines, and the frame shows the plain-language line with "Show the code" (diff, command, output); commands run in a visible terminal whose output is captured through shell integration | extension (decorations, `revealRange`, terminal), frame narration component, `mcpl` signal payload | a scenario edits a file: highlight, narration and diff match the Turso row |
| B5 | Pace and control: play, pause, step, skip, and "I'll do this one" (the operator makes the change; the step verifies it); each scenario starts a git checkpoint so any step can be undone | frame controls, `mcpl/runner.rs` hooks, extension | pause mid-scenario, do a step by hand, undo the last step |
| B6 | Fast: measure click → editor ready and → first guided step; optional background pre-start (`prewarm`, config) | `services/devforge.rs`, `devforge.toml`, plan log | numbers recorded in the log before and after |

## Decisions needed

1. Editor source: VSCodium's prebuilt `reh-web` instead of a fork
   (recommended, evidence above). Your forks then need no cleanup for
   DevForge.
2. Extension source: `packages/devpulse-vscode/` (TypeScript, built with the
   workspace), so the same package installs into a regular VS Code.
   Recommended.
3. A4 group names: Workspace, AI, Data, Graph, Network, System.
4. B6 pre-start: off by default (start on click, as today), or start in the
   background once boot is idle?
5. "Machine code" read as: the real code, diff, terminal commands and output
   behind each plain-language step. Confirm, or name what else it should show.

## Verification

- `cargo check -p devpulse-engine`, `cargo check -p devpulse_desktop_backend`,
  `cargo test -p devpulse-engine`, `cargo test -p xtask` for A1.
- `cd interfaces/desktop && pnpm check` — 0 errors, 0 warnings.
- Live, `cargo xtask run-dev`: Launch DevForge opens the editor on Windows;
  a guided scenario runs end to end with highlight, narration and code view.

## Log

- 2026-11-11 — Drafted after confirming the stack (DevForge + DevPulse
  extension + Clyffy MCP server). Not started.
- 2026-11-12 — Rewritten at owner direction (guided, fluid, learn by
  watching, transparent). Fork phases dropped: `EonsofStupid/vscode` is
  0 ahead / 23,198 behind upstream, and VSCodium publishes `reh-web` for all
  four target platforms with sha256 files (1.143.17232, 2026-10-28). Not
  inspected: the contents of `EonsofStupid/devforge`, `devforge-runtime`,
  `devforge-shippin`, `shippin-forge`. Not started.
