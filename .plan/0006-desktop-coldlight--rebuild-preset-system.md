---
id: 0006
boundary: desktop-coldlight
paths:
  - packages/coldlight/
  - interfaces/desktop/scripts/build/styledictionary/
  - interfaces/desktop/src/lib/design/
touches: [desktop-models, desktop-chat, desktop-devtools]
status: draft
owner: Jesse Hades Hall
created: 2026-10-10
updated: 2026-11-30
supersedes: []
specs:
  - packages/coldlight/ADR-001-RENDER-FORGE.md
  - packages/coldlight/COMPOSITION-CONTRACT.md
  - packages/coldlight/VISUAL-LANGUAGE.md
  - Design Tokens Format Module 2025.10 (W3C DTCG)
---

# Rebuild the ColdLight preset system

## ColdLight as a full design system and engine — 2026-11-26

Owner, 2026-11-26: "I also need to fix my notes for coldlight so its truly a
real full Design system and engine", after asking whether everything deleted
was restored, and: "the components are also going to be the base for
coldlight my design system … all of my major boundaries had notes and docs
saved to make it clear."

This section governs the work below it. The model ruled on 2026-11-30 comes
first and wins over anything later in this plan or in any ColdLight note. The
rest are proposals from 2026-11-26 still awaiting approval: one current
specification (N), ColdLight's engine made real and single-sourced (E), and the
deleted ColdLight files brought back through `recovered/` (R).

### The model — owner rulings 2026-11-30

> "the goal for coldlight is to be a full llibrary and design engine. Style
> dictionary is the engine. We have 11 axis, and then from there we have the
> raw css for style dictionary when it produces we have it tree shake during
> our multi stage building where it allows us to have the full library
> available during dev and then at build we include what is necessary"
>
> "the sections should just be predictable logical our files need to be
> limited to the proper 11 axis and then the names files should be the 11 json
> that are named"
>
> "accessible is crosscutting and not an axes"
>
> "get anything that conflicts with this updated and aligned"

It extends §0s (2026-10-22, D1–D6) and changes none of its rulings. The
11 axes are ADR-001's locked table.

**M1. Eleven axes, one spelling.** `backgroundColor`, `backgroundBlur`,
`shadow`, `border`, `animation`, `transition`, `typography`, `gradient`,
`color`, `borderRadius`, `opacity`. Each is one DTCG `$type`. The axis name
is spelled the same everywhere: in file names, token keys and generator code.
CSS property names appear only in generated CSS. Expanded, the composites
give 19 CSS properties. That includes `border-style` and `transition-delay`,
which today's 17 lack, because the kind files write composites as CSS text.

**M2. Token files.**

| Tier | Files | Holds |
| --- | --- | --- |
| Primitives | grouped by raw value type (color, dimension, duration, …) | raw values only; the only place a literal may appear |
| Semantic | exactly 11 files, `semantic/<axis>.tokens.json` | purpose-named tokens (the §0s role vocabulary: surface, raised, accent, danger …), each an alias of a primitive |
| Presets | the six families, `presets/<family>.tokens.json` | each family's roles, as aliases of semantic tokens. **Superseded by M11 (proposed):** they become recipe groups inside the 11 axis files |
| Kind | `components/<kind>/<kind>.tokens.json` | M3 |
| Feature | `domains/<domain>/features/<feature>/<feature>.tokens.json` (§5) | a feature's own looks, same sections and keys as a kind file |

Layout values (space, size, breakpoint, z-index) are primitives that Tailwind
reads for layout. They are not axes. Topic files that are one feature's look
(today `semantic/{chat,wizard,claude,layout}`, `presets/chat`) move to their
feature (0s.7).

**M3. The kind file.** Six sections, always in this order: `base`,
`variant`, `size`, `tone`, `state`, `part`. Inside a section the only keys
are the 11 axis names, plus one non-axis group, `box`, allowed in `base`,
`size` and `part`. `box` holds the component's own dimensions: `height`,
`minHeight`, `minWidth`, `paddingInline`, `paddingBlock`, `gap`,
`marginBlock`, `marginInlineStart` (`iconSize` joins when a kind uses it).
They come from dimension primitives. They are not page layout, so they are
not Tailwind's. Every value is an alias. Composites are DTCG objects, never
CSS strings. A `shadow` is a list of layers (depth, bevel, glow, per
`scripts/docs/sprints/SPRINT-COLDLIGHT-PIPELINE.md:110`), written as one
`box-shadow`.

Owner rulings 2026-11-30 on the file shape:

- **A partial change is a sub-value group,** named by DTCG's own sub-keys:
  `"border": { "color": … }`, `"typography": { "fontSize": … }`,
  `"transition": { "duration": … }`. A composite given whole writes its CSS
  shorthand (`border`, `transition`).
- **One-sided borders** keep the `border` axis and name their sides in
  `$extensions["com.coldlight"].sides` (for example `["blockEnd"]`); the
  generator writes `border-block-end`.
- **Focus outlines, cursor and `pointer-events`** leave the kind files for
  the cross-cutting rules: one focus ring, cursor from the interactive
  behavior, and no `pointer-events: none`.

`interfaces/desktop/scripts/build/styledictionary/kind-css.mjs` holds the
tables (`AXES`, `SHORTHANDS`, `BOX`) and is the one source for them.

**M4. Variant and tone:** §0s.2 unchanged. Actions keep `primary`,
`secondary`, `ghost` and `danger` as variants. `tone` (Spectrum's six) is for
status kinds only (D2). Spectrum S2's Button takes `negative` as a variant the
same way.

**M5. Accessibility is cross-cutting, never an axis.** Each rule lives in one
place, so no kind file can leave it out:

| Rule | Owner |
| --- | --- |
| Roles, `aria-*`, keyboard, and the state attributes `data-hovered`, `data-pressed`, `data-focus-visible`, `data-selected`, `data-disabled`, `data-open` (§0s.4) | behaviors |
| One global focus-ring token (color, width, offset), drawn as an `outline` on `[data-focus-visible]` in the base layer, never as a shadow | generator |
| `prefers-reduced-motion`: the animation and transition axes go to zero | generator |
| `forced-colors`: every element that paints a surface (background, shadow, gradient) gets a 1px inset outline in system colors, so its edge shows when those are dropped. An outline takes no space; a transparent border in `base` would have added 1px to every borderless kind (changed 2026-11-30 in A2b) | generator |
| The cursor follows the role the behavior sets: pointer for buttons, links, tabs, switches, checkboxes, radios and tree items; the arrow for menu items and options; not-allowed when disabled | generator (`kinds/base.css`) |
| Text and background contrast at least 4.5:1 for every variant × tone × state; no flashing more than 3 times a second | validator |
| Color never the only signal (WCAG 1.4.1): `danger` and the status tones also carry an icon or text | component |

**M6. States and specificity.** The generator selects states only through
M5's attributes: no `:hover` or `:active`. It emits them in a fixed order
(hover → focus-visible → pressed → selected → open → disabled) so the later
state wins. Selectors sit in `:where()`, so the CSS layer order alone decides
between base, kind, scope and feature rules. That order is declared once, in
one file.

**M7. Engine and build.** Style Dictionary is the engine and emits all raw
CSS. Foundation CSS (primitives, semantic, scopes, base, focus ring) ships
whole. Each component imports its own kind CSS. In dev the full library loads;
in a build only the imported kinds are bundled.

**M8. Library and features.** ColdLight holds each kind once:
`primitives/<kind>/` (behavior and ARIA, no styling) and `components/<kind>/`
(the styled product people import). A feature never copies a component. It
keeps its looks (M2's feature file) and its composed UI beside it.

**M9. The gate.** The token validators fail the build on:

- a kind or feature key that is not an axis or `box`;
- a literal or `var()` fallback outside primitives;
- M5's contrast and motion rules;
- a source token or look that no output emits (M10).

`cl-primitive-verify` checks the same model.

**M10. Unused stays available, and dev uses it (owner 2026-12-01).** "we want
unused to stay available to become used it needs to be used during dev at
least then so we stop having confusion." Every look, variant, state and token
in a source file is emitted, so the dev build loads it and it can be picked.
Nothing is held as data only (`$extensions … unused`). Nothing is removed,
parked or proposed for removal because no caller renders it yet. Being unused
is never a finding to clean up. Only M7's build trimming leaves a look out of
a release bundle, and it does that by import, never by deleting the source.
It applies to:

- Button's 7 parked looks: `destructive`, `destructive-hover`, `primary-hover`,
  `primary-active`, `primary-disabled`, `secondary-hover` and `ghost-hover` (A3);
- the 132 never-emitted tokens (A4);
- the presets' `background-image` / `background-alpha` pair. Withdrawn: my
  2026-11-30 proposal to remove it.

**M11. Recipes and a theme per entity (owner 2026-12-01).** "We should only be
authoring the json 11 files that have defined style dictionary requirements
fully meet that allow us then to have the recipes individually be grouped and
then can also be mixed and matched so we are not having to abuse override but
rather having a true per entity theme system." This corrects §0s D1, where
the family is a scope that sets every look below it, and M2's presets tier.

*Proposed, for owner review:*

- **Authored values live only in the 11 axis files.** Each axis file groups
  its tokens by recipe: `<axis>.<recipe>.<role>`, for example
  `backgroundColor.glass.raised`, `backgroundColor.vector.raised` and
  `borderRadius.vector.control`.
  - The recipes are today's six families (neuro, glass, retro, chrome, flat,
    stark) plus the owner's flat vector 2.0 (`vector`).
  - Every recipe in an axis defines the same roles. A missing role fails the
    build, so any mix is complete.
  - Recipes are DTCG groups, not the deleted JS `recipe.ts` or `recipes/`
    folder.
- **Mix per axis, per entity.** An entity (a component, a feature, any
  element) picks a recipe per axis with `data-<axis>="<recipe>"`, from a
  component prop or a container.
  - The generated CSS sets that axis's role variables. Custom properties
    inherit, so the nearest choice wins through the cascade's own
    inheritance: no specificity fights, no `!important`.
  - Recipes in different axes never touch the same property, so mixing them
    never overrides.
- **A theme is data:** one recipe per axis, saved under a name.
  - Today's `data-surface="<family>"` becomes the shorthand that sets all 11
    axes to one recipe, so every current look keeps working.
  - The ColdLight default theme is the owner's mix: vector for content and
    controls. Overlay kinds (dialog, popover, sheet, toast, menu) default
    their material axes to glass in their kind file.
- **Kind files name roles, not values** (`"backgroundColor": "raised"`). The
  selected recipe supplies what `raised` is, as kinds read the family's
  `--surface-role-*` today.
- **Nothing is lost (M10):** each `presets/<family>.tokens.json` moves into
  the axis files as that family's recipe, with byte-identical CSS checked.

**M12. Light and dark, tuned for eye care (owner 2026-12-01).** Both modes are
first-class and tuned separately, not inverted. Glow, bevel and depth go on
surfaces, edges and display headings. Body and UI text stay crisp, with no
`text-shadow`. This supersedes `VISUAL-LANGUAGE.md`'s "dark variant only" and
"text neumorphism" for body text. Contrast: WCAG 2.2 AA is the gate the build
fails on (4.5:1 text; 3:1 large text and UI parts). APCA, the perceptual model
behind WCAG 3, tunes each mode.

*Proposed:*

- **Where modes live.** A color with two mode values keeps both in its axis
  file. The generator writes CSS `light-dark()`, which follows `color-scheme`.
  Any entity can set its own scheme, which makes the scheme part of the
  per-entity theme. A non-color mode difference sits in
  `$extensions["com.coldlight"].modes`.
  - Style Dictionary 5.8.0, the latest, does not read the DTCG Resolver
    Module 2025.10 (checked in its source). The build also generates a
    resolver document from the files, so other tools can read the modes.
- **Eye care:**
  - no pure black or white. Dark-mode text stays near L 0.92 (not 1.0) to
    cut halation, and light-mode paper stays at L 0.95–0.97 (as
    `modes/light.tokens.json` already has it);
  - accents lose chroma in dark mode, so they don't vibrate against the
    background;
  - glass only on floating layers, and solid under
    `prefers-reduced-transparency`;
  - APCA targets reported per mode (body Lc 75 or more, UI Lc 60 or more,
    and a ceiling in dark mode against glare).
- The primary Button's 4.37:1 is fixed under these rules in A3.

**M13. Interaction in material and in shape/physics (owner 2026-12-01).**
"We allow for a mixture to ensure the best experience when necessary."

*Proposed:*

- **Material:** each recipe defines its own state deltas on the material axes
  (`backgroundColor`, `backgroundBlur`, `gradient`, `shadow`, `border`,
  `opacity`). Glass brightens its edge and sheen; vector shifts its fill.
- **Shape and physics:**
  - `borderRadius` morphs between states;
  - press squish and spring settle are keyframes on the `animation` axis
    (this answers "Open: axis 5": the axis holds duration and keyframes, and
    `transform` stays inside keyframes, so no twelfth axis);
  - springs are authored as stiffness / damping / mass on the `transition`
    axis and generated as CSS `linear()` easing.
- **The mix:** CSS by default, with no script on press, hover or open. Where
  the pointer drives the motion (drag, fling, a sheen following the cursor),
  a behavior uses Svelte's built-in `Spring` (`svelte/motion`, no new
  dependency) and writes custom properties. Reduced motion stops both.

**M14. One authored source, forced; sections named once (owner 2026-12-01).**

> "We are owning and building coldlight first. all existing UI will be
> properly authored as JSON that style dictionary will produce. We have 11
> axis, and need to correct the confusion and have it use true named files
> the json are properly forced so we are building out the concept that our
> pages sections are all properly canonically named and borng and predictable
> where we have the sections defined in chat and in the actual website so we
> can have a true drag and drop defined and cssgrid and flexgrid"
>
> On Tailwind: "we properly register tailwind i thought already to manage the
> structure and layout and have it so json is the only thing we author and it
> is forced to adhere to absolute strict senior dev practices for style
> dictionary"

Section names: both, landmark names in code and the app's familiar names as
layman labels. Order: the 11 axis files first.

Ruled:

- **JSON is the only authored source,** for looks and for structure. Style
  Dictionary produces every CSS output and Tailwind's registration. It
  already writes `@theme` (`coldlight/tailwind-theme`, 25 files in
  `packages/coldlight/theme/`) and `@utility` (`coldlight/tailwind-typography`).
  Tailwind classes place things on the page. They never carry a value the
  JSON does not define (M2's layout primitives, 0e).
- **Forced.** A schema per file kind fails the build on a file name outside
  the list, a token whose `$type` does not belong in its file, a literal
  outside primitives, or a missing recipe role (M9, M11).
- **The 11 axis files come first,** before the workshop's W1.

*Proposed, for owner review:*

- **Structure sits beside the axes, not as a twelfth axis** (as accessibility
  does). Layout primitives (space, size, breakpoint, layer) stay as M2 has
  them. Sections join them as one source of canonical names and layouts.
  DTCG has no grid type, so each layout's areas sit in
  `$extensions["com.coldlight"]`. The generator writes Tailwind
  `@utility layout-<name>` (areas, columns and rows per breakpoint) and
  `@utility area-<section>` (`grid-area`), so placement stays Tailwind's.
- **Names.** In code, the HTML and WAI-ARIA landmarks: `header`, `nav`,
  `main`, `aside`, `footer`. Each has a layman label taken from what the app
  calls it today (Top bar, Sidebar, Context panel, Status bar). A surface adds
  its own named sections inside a landmark, for example chat's `thread` and
  `composer`, each with both labels (the vocabulary pattern).
- **One source, three outputs:** the Tailwind utilities, a TypeScript union
  of section names, and the drop targets: each section lists the block
  categories it accepts (`BLOCK_CATEGORIES` in `blocks/kinds.ts`). The VPB
  and chat (A2UI) address the same names, so "put it in `aside`" means one
  place everywhere.
- Today three vocabularies name the same regions (K14). They become this one
  list.

**Open:** axis 5. The ADR types `animation` as a duration only. DTCG has no
animation or keyframes type. Recommended: the axis keeps the duration, and
the kind file's `state` section names the keyframes.

### Conflicts with the model (found 2026-11-30)

| # | Where | Conflict |
| --- | --- | --- |
| K1 | all 20 kind files | keys are CSS properties; Button 14 of 16, Panel 12 of 13; composites are CSS strings; raw `oklch(…)` literals (Button) |
| K2 | `interfaces/desktop/scripts/build/styledictionary/kind-css.mjs` | concern groups instead of axes; `:hover` / `:active` beside `[data-pressed]`; `checked` on `data-state`; literal fallbacks (`2px`, `currentColor`, `brightness(1.1)`); no reduced-motion, forced-colors or `:where()` |
| K3 | `tokens/src/semantic/` (15 topic folders), `presets/chat.tokens.json` | not the 11 axis files; feature looks in the global set |
| K4 | behaviors | `usePress`, `useHover` emit no attribute and nothing uses them; `useButton` sets `role="button"` on a native button and `aria-disabled` without `disabled`; toggle uses `data-state="on"` |
| K5 | `components/button/` | `tokens.ts` (second token source, exported); `schema.ts` hand-types the variants; header `@defaults` literals; icon and label slots never rendered; hover and pressed looks parked under `unused` |
| K6 | CSS layers | three orders: `styles/index.css:4`, kinds imported into `layer(components)`, §4 |
| K7 | build | `app.css` imports the whole library in every build |
| K8 | notes teaching 8 or 20 axes, `intent`, `preset`, inline `renderForge` or `useColdLight` | `ADR-001-RENDER-FORGE.md`, its near-copy `ADR-001-STYLE-MACRO.md`, `CLAUDE.md`, `.claude/CLAUDE.md`, `DesignArchitecture.md`, `MASTER-PLAN.md`, `COLDLIGHT.md`, `CLASS_COMPOSITION.md`, `INVENTORY.md`, `STYLE_GUIDE.md`, `VISUAL-LANGUAGE.md`, `PRESET_SYSTEM.md`, `config/coldlight/styledictionary/SD5-OKLCH.md`, `docs/S2-STYLE-MACRO-REFERENCE.md` |
| K9 | `.claude/skills/cl-primitive-verify/SKILL.md` | requires `_internal/`, `_shared/cn.js`, `useColdLight()`, zero ARIA in shells |
| K10 | `interfaces/desktop/src/lib/design/` (4,441 tracked files, brought back by `2cd13bb9` "restore historical project sources", 4,297 of them in `recovered/repo/SOURCES.tsv`) and `packages/coldlight/` (1,696) | two ColdLights (found 2026-12-01). C2c never ran: the build reads the token sources (`paths.source`, `tokens/src`) and the kind files (`paths.componentSource`) from the restored app copy, and writes into the package. The package has no `tokens/`. Every kind-file change since has been made in both copies (A2a: 28 app + 22 package files; A2b: 35 + 37) |
| K11 | `tokens/src`, outside `primitives/`, `semantic/`, `presets/` | 26 files, 1,712 tokens the build never reads (`sd.config.mjs:965` reads only `*.tokens.json` in those three folders and `svg-presets.json`). Among them: `modes/light.tokens.json` (the light mode never reaches CSS), `components/composite.json` (82), `tier-1/`, `tier-2/`, `style-presets.json` (1,297, marked "no longer read") and 19 topic `primitive.json` / `semantic.json` files. Some repeat read tokens (`tier-1/surfaces.json` and `surface/primitive.json`; two `textStyle` sets) |
| K12 | `src/lib/design/config/coldlight/styledictionary/`, `styledictionary-v5/` | two older Style Dictionary configs beside the live one in `scripts/build/styledictionary/` |
| K13 | ADR-001, both ColdLight `CLAUDE.md` files, M2 | state that the 11 axis files exist. They do not: `semantic/` is 34 files in 18 topic folders, beside 7 preset files and 12 more top-level topic folders |
| K14 | region names | three names for the same regions: the shell's `TopBar`, `Sidebar`, `StatusBar` and context panel (`layouts/app/`); `topbar-height`, `sidebar-expanded`, `context-width`, `statusbar-height` (`semantic/layout/shell.tokens.json`, under `layout.*`, which no Tailwind theme filter registers); the VPB's `app-shell`, `top-bar`, `side-nav`, `status-bar`, `dock`, `chat-frame`, `chat-topbar`, `chat-sidebar` (`blocks/kinds.ts`) |

### Alignment phases (2026-11-30)

At most 5 hand-written files per phase. A mechanical conversion is one
batch, checked by a command. Approval comes between phases.

| # | Outcome | Files | Check |
| --- | --- | --- | --- |
| A1 | The rule sources state the model (K8 in part, K9) | this plan, `ADR-001-RENDER-FORGE.md`, `CLAUDE.md`, `.claude/CLAUDE.md`, `cl-primitive-verify/SKILL.md` | no rule source names 8 or 20 axes, `intent`, `preset` or inline `renderForge` as current |
| A2a | *Done 2026-11-30.* Every kind, feature and preset file is keyed by the 11 axes, sub-value groups and `box`. The generator reads them through `AXES` / `SHORTHANDS` / `BOX` and rejects any other key, a misplaced `box`, an unknown group and out-of-order sections. A preset's variables keep their CSS names (`--preset-<id>-<css property>`), which the family scopes and the inline chain read | `kind-css.mjs`, `surface-scopes.mjs`, `sd.config.mjs`, both tests; 20 kind files (both copies), 5 feature files, 7 presets, one batch | `ds:tokens:check`: every CSS output byte-identical (232, 0 changed); 33 token tests; `pnpm check` 0 errors in both packages |
| A2b | *Built 2026-11-30; waiting for the owner on screen.* The `PENDING` keys left the kind and feature files. Only the presets' inline-chain pair remains. `kinds/base.css` (generated, imported first) holds one focus ring (`border.focus`, `borderWidth.thin`, `outlineOffset.md`, no fallbacks), the cursor by role, and reduced motion, all under `:where()`. The ring replaces 10 per-kind outlines and the interactive rules' `currentColor` ring. `pointer-events: none` is gone; a disabled Card link drops its `href`. Eight one-sided borders take `sides` and write logical properties. Physical padding and margin became `box`, with `$type: dimension`. The transcript reader's `overflow-wrap` became `wrap-anywhere`; its `overflow` was already Card's. Surfaces get the forced-colors edge | `kind-css.mjs`, its test, `build.mjs`, `Card.svelte`, `TranscriptReader.svelte`; the kind and feature files (one batch) | CSS diff limited to these rules (reviewed line by line); 36 token tests; `pnpm check` 0 errors in both packages; owner on screen |
| A2c | Literals become aliases, composites become DTCG objects, and the validator turns strict on both. Needs A4's axis files first | the kind and preset files | `ds:tokens:check`; screenshots |
| A2d | Attribute states (M6): the generator drops `:hover`, `:active`, `:focus-visible` and `data-state="checked"` once the behaviors emit the attributes (A3 onward). The undefined `--hover-filter` / `--active-filter` brightness looks become state-section deltas per kind | `kind-css.mjs`, per kind | owner on screen, per kind |
| A3 | Button, the reference action (K4, K5): states from behaviors, slots rendered, the schema from the generated unions. The 7 parked looks are emitted (M10): `destructive` as a variant beside `danger`, and the hover, pressed and disabled looks as state entries. Nothing stays under `unused`. The two variants mean different things (owner 2026-12-01). `destructive` is the outcome: the action removes or loses data (delete, revoke, archive, purge, clear), often irreversibly. `danger` is broader: a costly mistake that deletes nothing (pay, publish live, change permissions, decline). Callers move by meaning. Seven delete, purge or clear Buttons take `destructive`: Turso row delete, RRO purge, HF token clear, chat Clear all, DeleteConfirmDialog, VPB block delete, and the story's "Delete Project". DecisionCard's Decline stays `danger`. The demo and stories show both | `use-button.svelte.ts`, `Button.svelte`, `button.tokens.json`, `schema.ts`, `Button.test.ts` | `pnpm check`; tests; owner on screen |
| A4 | `semantic/` becomes the 11 axis files; feature looks leave the global set (K3). **Absorbed by T0–T1z (2026-12-01)** | token moves + aliases, one batch | `ds:tokens:check` identical output |
| A5 | One layer order (K6) | `index.css` files | `pnpm check`; live look unchanged |
| A6 | Build trimming (K7) | component CSS imports, `app.css` | dev loads every kind; a build bundles only imported kinds |
| A7 | The remaining K8 notes rewritten, or moved to `docs/history/` with a "superseded by" header, `ADR-001-STYLE-MACRO.md` included; none deleted (M10) | the notes, 5 per phase | no note teaches a superseded rule |
| A8 | The other references, one pattern per phase: field, overlay (Dialog), collection (Tabs), surface (Card), status (Badge), text | per pattern | as A3 |

### Verified state (2026-11-26)

Method: git history of every deletion on `main` compared with the index by
blob and by moved-file similarity; two read-only reviews of the package code
and of every note; `node scripts/build/styledictionary/build.mjs --check`.

1. **ColdLight exists twice.** `packages/coldlight/` has 1,670 tracked files.
   `interfaces/desktop/src/lib/design/` has 4,443. It came back in
   `2cd13bb9` (2026-11-06). The old tree is still the live one:
   - `src/app.css:2` imports `./lib/design/index.css`, not the package's.
     The desktop copy lacks `border-default.css`.
   - `sd.config.mjs:159-161` reads token sources from
     `src/lib/design/tokens/src` and kind tokens from
     `src/lib/design/components`. The 20 package `<kind>.tokens.json` files
     are byte-identical copies that the build does not read.
   - `build.mjs:165-170` mirrors about 109 outputs back into the old tree.
   - 37 app files import `$lib/design/...` (102 lines).
   - The desktop's `tsconfig.json:14` excludes `src/lib/design/**`, so none of
     it is type-checked.
   - `interfaces/desktop/scripts/build/styledictionary/tokens/src` (160 files)
     is a third, unread, byte-identical copy.
2. **The token build is current.** `--check`: 232 outputs verified, 0 changed.
   It reports 52 `$description` collisions.
3. **Engine gaps:**
   - `catalog/`, `taxonomy/` and `recipes/` are empty, and `patterns/` exports
     nothing.
   - `provider/` and `attachments/` have no export and no importer.
   - `ds:generate` and `ds:validate` point at missing scripts, so `ds:build`
     fails after the token step.
   - `coldlight:generate` loads a deleted config.
   - There is no Vite plugin; `src/lib/design/vite-plugin.ts` is a stub.
   - `coldlight.config.ts` is stale: its roots point at the old tree, and the
     build does not read it.
   - The staged `sd/preprocessors/ts-to-dtcg.ts` loads a deleted config.
4. **Kinds:**
   - Primitives: 46 kinds with specs; 9 render a `.svelte`; none have tests,
     stories or a README.
   - Components: 99 kinds. 54 have tests and 0 have stories. 28 take no ARIA
     from the shared behaviors. Only 20 of 99 have a kind token file.
5. **The component catalog is gone and has no replacement.**
   `components/_base/component-map.ts` (2,173 lines, `e76c8894`, 2026-03-23),
   `generated/component-registry.json` (`0382f352`) and
   `generated/ui-catalog.json` (`1f85fe35`) listed every kind with its
   category, slots, a11y link and axes. Today only `primitives/catalog.ts`
   exists, and it covers 46 a11y specs.
6. **Deleted and not back (ColdLight only).** About 170 files and 58,900
   lines. The list was written outside the repository and is not kept; R1
   regenerates it from `git log --diff-filter=D` on `main` into
   `recovered/repo/`, with deleting commit and date. The largest groups:
   - 79 per-kind preset token files (14,559 lines, `1f85fe35`). Replaced on
     2026-10-22 by 7 family files plus kind files, which cover 20 of the 79
     kinds.
   - Token sources: 25 files, 27,785 lines.
   - The colour file: 911 lines.
   - 5 primitive token files (June).
   - 14 build outputs.
   - The March Style Dictionary config and build scripts (4 files).
   - About 21 small `design/` files (behaviors, builders, surfaces, panels).
   - Visual page builder tools: 1 gone, 5 only in `recovered/`.
7. **Notes: 135 hand-written notes.**
   - 1,405 generated TypeDoc pages in `.cowlevel/` still use the old package
     name `@devpulse/design`.
   - 65 more notes are in the old tree, and differing copies are in
     `scripts/docs/sprints/`.
   - Current: `COMPOSITION-CONTRACT.md`, `VISUAL-LANGUAGE.md` (palette),
     `docs/DTCG-REFERENCE.md` §1–12, `docs/BEHAVIORS-ORPHAN-HOOKS.md`, the
     Style Dictionary 5 and Tailwind 4 reference series, and parts of both
     `CLAUDE.md` files and `PARKING-LOT.md`. The rest is stale, superseded,
     duplicated or sprint history.
   - The notes contradict each other on 27 subjects, among them:
     - the layer model;
     - who owns ARIA (Melt UI, or "zero ARIA in primitives", against the
       2026-10-22 ruling);
     - Zod against ArkType;
     - 8, 11 or 20 axes;
     - 4, 6 or 7 families;
     - the data-attribute tiers;
     - Tailwind as visual or layout-only;
     - where tokens are authored;
     - catalog against taxonomy.
   - Plan §0s (2026-10-22) has already decided most of these. The notes were
     never rewritten to match: §0s.9 named ADR-001, RENDERFORGE, TRUTH,
     PRESET_SYSTEM and TOKEN_PIPELINE for rewrite.
   - The specification a full system needs exists only here in the plan, or
     nowhere:
     - the family × role surface model;
     - the kind-file contract;
     - the public prop vocabulary (layman and advanced);
     - states;
     - the Provider and scopes;
     - theming and modes;
     - motion;
     - the CSS layer order;
     - the generated-output inventory;
     - per-kind docs;
     - the a11y and test contract;
     - Storybook;
     - the framework-free core;
     - versioning and migration;
     - icons, i18n and RTL;
     - z-index.

### Target — what "a real full design system and engine" means here

Established systems split documentation the same way: Material, Carbon,
Spectrum and Atlassian. **Foundations** (tokens, colour, type, space,
elevation, motion, icons) come first. Then **components**: one page per kind
with anatomy, API, states, a11y and usage. Then **patterns**, then the
**engine** (how tokens become CSS and types), and **contribution and
release**. Decisions are recorded as ADRs (MADR format), one per decision,
never edited after acceptance. Per-component pages are generated from the
same data the code uses, so they cannot drift. ColdLight follows that:

| Layer | Source of truth | Generated from it |
| --- | --- | --- |
| Rulings | `packages/coldlight/DECISIONS.md`: every owner ruling verbatim, dated, with its source file:line; later rulings name what they supersede | — |
| Foundations | DTCG token files in the package | CSS, Tailwind `@theme` (layout only), TS unions, token manifest |
| Kinds | `primitives/<kind>/<kind>.spec.ts` + `components/<kind>/<kind>.tokens.json` + `<kind>.types.ts` | **the catalog**: one entry per kind (category, slots, roles, keyboard, a11y link, variants, tones, sizes, states, accepted concerns) → `generated/catalog.json` + TS, per-kind doc pages, Storybook controls, validators |
| Engine | `docs/spec/` chapters | — |
| History | `docs/history/`: superseded notes, moved unchanged with a "superseded by … on …" header | — |

The specification chapters live in `packages/coldlight/docs/spec/`:

1. `00-overview.md`: what ColdLight is, what it serves (the app and a future
   React consumer, through a framework-free core), the entry points, and the
   layman and advanced vocabulary.
2. `01-architecture.md`: tokens → behaviors → primitives → components →
   blocks, with what each layer may and may not do. Also the package
   boundary, `#coldlight/*`, and feature UI adapters (from the composition
   contract).
3. `02-foundations.md`: token tiers (DTCG 2025.10), families × roles, colour
   in OKLCH with the palette rules, type roles, space, radius, elevation,
   motion and reduced motion, icon sizes, z-index, modes (dark now, light as
   L1).
4. `03-styling-contract.md`: the data-attribute vocabulary, states as
   React Aria attributes, the CSS `@layer` order, the single `app.css` entry,
   Tailwind as layout only, and SVG filters.
5. `04-components.md`: the kind file set, the public props (variant, tone,
   fillStyle, size, role, surface), controlled state, ARIA ownership, and how
   to add a kind.
6. `05-engine.md`: the Style Dictionary 5 config, transforms, preprocessors
   and formats; every output and where it goes; the check mode; the renderer
   (`styleAttrs`, `renderForge`); the catalog generator; the validators; and
   the Vite plugin decision.
7. `06-provider-and-scopes.md`: the per-concern Provider API and nested
   scopes.
8. `07-quality.md`: the a11y contract, test conventions, Storybook as the
   workshop, and performance budgets.
9. `08-release-and-migration.md`: release-please, versioning, deprecation,
   and "dead code stays until included".

`README.md`, `CLAUDE.md` and `.claude/CLAUDE.md` become short entry points
that link here and agree with each other. Nothing is deleted. Superseded
notes move to `docs/history/`. Deleting any of them needs the owner's OK per
item.

### Documentation and engine phases (proposed 2026-11-26, not approved)

Each phase touches at most 5 files, except the mechanical moves marked †,
which are one `git mv` set checked by a command. Approval comes between
phases. Notes are written from the code as it is at that phase, never from
memory.

| # | Outcome | Files | Check |
| --- | --- | --- | --- |
| N1 | `DECISIONS.md`: every owner ruling found (notes, sprints, plan 0006 §0s and later), verbatim, dated and sourced; for each superseded ruling, the ruling that replaced it | `packages/coldlight/DECISIONS.md` | every entry's file:line opens to the quoted text |
| N2 | Spec chapters 00–02 | `docs/spec/00-overview.md`, `01-architecture.md`, `02-foundations.md` | every path and token name in them exists (script check) |
| N3 | Spec chapters 03–05 | `docs/spec/03-styling-contract.md`, `04-components.md`, `05-engine.md` | as N2; 05 lists every `build.mjs` output |
| N4 | Spec chapters 06–08; entry points rewritten | `06-…`, `07-…`, `08-…`, `README.md`, `CLAUDE.md` | as N2; no contradiction left between entry points and spec |
| N5† | Superseded, stale and sprint notes moved to `docs/history/` with a header naming what superseded each; `.claude/CLAUDE.md` rewritten; `ONBOARDING-CASCADE.md` moved to the onboarding owner (decision 7) | about 110 moves + 1 edit | `git diff -M --stat` shows only renames plus the headers |
| E1† | Token sources live in the package: `packages/coldlight/tokens/` holds the DTCG sources; `sd.config.mjs` reads them and the package's kind files; the unread third copy is listed for the owner | moves + `sd.config.mjs` | `ds:tokens:check` 0 changed |
| E2 | The app loads ColdLight from the package: `app.css` imports `@devpulse/coldlight/index.css`; the mirror into `src/lib/design/` stops | `app.css`, `build.mjs`, `index.css` | `pnpm check`; live: the app looks the same (screenshots before and after) |
| E3… | The 37 `$lib/design` importers move to package entry points, 5 files per phase | the importers | `pnpm check` per phase |
| E4 | The catalog: the build emits `generated/catalog.json` + `catalog.ts` from specs, kind tokens and types, replacing the deleted map, registry and UI catalog | `scripts/.../catalog.mjs`, `build.mjs`, `catalog/index.ts`, package `exports` | every one of the 99 components and 46 primitives has an entry; missing data is listed, not invented |
| E5 | Validators run: `validate-specs` and catalog coverage join `ds:tokens:check`; `ds:generate`, `ds:validate` and `coldlight:generate` point at working scripts or are removed with the owner's OK | `package.json` scripts, validators | `pnpm ds:build` completes |
| E6 | Per-kind doc pages generated from the catalog (`docs/kinds/<kind>.md`), and Storybook controls read it | generator, Storybook preview | a page per kind; a story shows the catalog's variants |
| E7 | Old-tree inventory: for each folder in `src/lib/design/`, what the package already covers, what must be absorbed and what is history; nothing removed without the owner's OK per item | one inventory file | owner review |
| R1 | The ColdLight deletions come back into `recovered/repo/` byte for byte, each with a `SOURCES.tsv` digest and note | `recovered/repo/...`, `SOURCES.tsv` | `restore_history.py --check` |
| R2 | The 79 per-kind presets are read for values the kind files lack. For the 59 kinds without a kind file, the values become kind token files (decision 4) | kind token files, 5 per phase | `ds:tokens:check`; screenshot per kind |
| R3 | The March Style Dictionary config and scripts are compared with today's `sd.config.mjs`; anything today's lacks is absorbed | `sd.config.mjs` and its modules | `ds:tokens:check` |

Order: N1 → N2–N4 (the spec describes the target and marks what is not yet
true) → R1 → E1 → E2 → E3… → E4 → E5 → E6 → R2 → R3 → N5 → E7. N1 comes
first because every later phase cites it.

### Decisions needed (2026-11-26)

1. The documentation layout above (`DECISIONS.md` + `docs/spec/` + generated
   per-kind pages + `docs/history/`). Recommended.
2. Superseded notes move to `docs/history/` unchanged, with a header; none
   deleted. Recommended.
3. Blocks: notes call them a JSON payload for the visual page builder,
   "where ARIA is applied", or page-level compositions. The code has Svelte
   blocks. Recommended: page-level Svelte compositions of components, with
   no new ARIA of their own.
4. The 79 old per-kind presets: mine their values into kind token files for
   the 59 kinds without one (recommended), or restore them as files.
5. Vite plugin (`VITE_PLUGIN_SPEC.md`, never built): build it, or record it as
   history.
6. Visual page builder (VPB) debug tools, deleted 2026-03-20 and partly in
   `recovered/`: restore as a devtool, or keep as history.
7. `ONBOARDING-CASCADE.md` is an app onboarding spec, not ColdLight. Move it
   to the onboarding owner under plan 0001. Recommended.
8. `patterns/`: documentation only, or code?

## Research checkpoint — 2026-10-27, before further UI implementation

Owner requested research of the code, established practice and actual app
before resuming changes. This checkpoint records findings, not completion
of the styling migration or AgentHub. No application implementation changed
for this audit. Base revision: `6c3facad`.

### The intended product and authoring contract

Rich, distinctive surfaces must remain coordinated, generated, reusable and
fast. The two stages are (1) ColdLight behavior plus typed, styled base
components and (2) feature-local renderers composed from those components.
Feature orchestration supplies data and callbacks; it does not invent a
second visual system. Runtime state changes choose generated CSS through
typed attributes. They do not rebuild visual declaration strings per row.

Use the existing package as the working interpretation of the owner's
`built/component/componentname/compname.svelte` description. Whether that is
a literal requested directory name remains an explicit clarification; no
directory renames have been made. The proposed concrete arrangement is:

```text
packages/coldlight/components/<kind>/
  Kind.svelte             # base markup, behavior hookup, attributes
  kind.types.ts           # authored public props
  kind.tokens.json        # authored variants, parts and states
  kind.generated.ts       # generated unions/defaults, never hand edited
  index.ts                # public API
interfaces/desktop/src/lib/domains/<domain>/
  ui/<name>/
    Name.svelte           # presentational composition
    name.types.ts         # local props/callback contract
    name.tokens.json      # feature visual differences; discovery still needed
    index.ts
  feature/                # orchestration and layout
  data-access/            # service + state; sole IPC ownership
```

This follows plan 0001 B4.3's newer local-type contract. Older
`COMPOSITION-CONTRACT.md` examples use flat UI files and global state paths;
ColdLight's `CLAUDE.md` still describes inline RenderForge and old primitive
paths. Reconcile these documents with this plan's approved 0s model before
another agent follows contradictory instructions. Props/derived presentation
are permitted in UI; the restriction is on importing feature state or doing IO.

### Verified source-to-screen path

All paths below are repository-relative; SD means
`interfaces/desktop/scripts/build/styledictionary/`.

| Stage | Existing owner and evidence | Remaining gap |
| --- | --- | --- |
| Authored tokens | `SD/tokens/src/{primitives,semantic,presets}/`; colocated `packages/coldlight/components/*/*.tokens.json`; SVG token inputs | `SD/sd.config.mjs:933` does not discover `domains/**/ui/**/*.tokens.json`. Feature colocation is not wired. |
| Transform | Real Style Dictionary 5.3.1; `SD/build.mjs`, `sd.config.mjs`, `preprocess-extends.mjs`, `kind-css.mjs`, `surface-scopes.mjs` | Collection stubs still execute and describe an obsolete source. Deterministic full-build/stale-output checks remain to prove. |
| Generated output | `packages/coldlight/styles/`, `theme/`, `types/`, component `*.generated.ts`, generated surface vocabulary/catalog | Multiple old and new consumers remain. Generation must be a normal build prerequisite; checked-in output alone can drift. |
| Runtime CSS | desktop `src/app.css` imports `@devpulse/coldlight/index.css`, which imports token layers, scope CSS, kind CSS, SVG glue and old RenderForge glue | All visual Tailwind registrations are still imported; layout-only boundary is not achieved. Measure production assets before choosing any splitting strategy. |
| Base component | `components/card/Card.svelte` uses `styleAttrs`, local props and generated defaults | 95 component folders excluding `_base`; only 10 contain their named kind-token file. This measures coverage, not full correctness: Select's trigger still uses the old path. |
| Scope provider | `provider/ColdLightProvider.svelte` emits accent, scheme, neumorphism, animations and scale | It does not expose the generated `surface` family axis. Complete the provider/scope contract and test nested overrides instead of assuming all scope axes already work. |
| Feature composition | `domains/chat/ui/SessionRow.svelte` and `feature/ChatAgentTurn.svelte` | SessionRow builds inline visual variables, uses visual utilities and inline props; ChatAgentTurn directly couples presentation to agent state. Complete the planned local UI adapters. |
| SVG | root `src/routes/+layout.svelte` mounts `SvgFilters` once; shared filter registry/definitions and surface components exist | Prove ID uniqueness, clipping, contrast, reduced motion and actual paint cost. The comment promising GPU-only filter cost is not performance evidence. |

The 10 kind-token folders are button, card, dialog, log, popover, select,
sheet, toggle, toggle-group and tooltip. Existing generated surface families
are chrome, flat, glass, neuro, retro and stark. Use the generated inventory
for a review matrix; do not create a second hardcoded family registry.

Build wiring was checked in desktop `package.json`, `vite.config.ts`, Tauri
`tauri.conf.json` and `lefthook.yml`. Dev/build scripts do not invoke token
generation; Vite only installs Tailwind and SvelteKit. The token hook watches
`packages/coldlight/tokens/tokens.ts`, not the actual JSON inputs. Repair the
existing build path and hook coverage, including a read-only freshness check.

### Reproduced checks and review-surface gaps

Installed versions: Svelte 5.51.2, SvelteKit 2.52.0, Vite 7.3.2,
Style Dictionary 5.3.1. No dependency upgrades were made.

| Check | Observed result |
| --- | --- |
| `node --test` on `SD/{preprocess-extends,kind-css,surface-scopes}.test.mjs` | 26 passed. Covers references, inheritance, invalid inputs, kind selectors/types and complete family role/axis coverage. Does not prove live visual fidelity. |
| desktop `pnpm exec vitest run --config vitest.config.arch.ts tests/architecture/coldlight-boundary.test.ts` | 2 passed. Package import direction is intact. |
| desktop `pnpm check` | 0 errors, 0 warnings. `tsconfig.json` excludes `src/stories/**`, so this does not validate the Storybook examples. Log: `.userdata/logs/coldlight-research-svelte-check.log`. |
| root `node scripts/hooks/coldlight-boundary.mjs` | Fails: undefined-var 218 / baseline 176; tailwind-visual 2497 / 2298; visual-theme-token 732 / 732; raw-value 1089 / 574. Regex matches require triage; they are not counts of proven rendering bugs. Do not raise the baseline to make it green. |
| Existing `/ui-demo` source | Only Button variants/sizes/states. The page itself contains visual Tailwind utilities. It does not demonstrate the requested composition system. |
| Existing Storybook configuration | Only scans desktop `src`; preview a11y mode is `todo`. A green test run is not an enforced accessibility or full-library visual gate. |

`src/stories/shards/Button.stories.svelte` still imports `ButtonIntent` and
passes `intent` while the real component uses generated `variant` vocabulary.
Repair that existing fixture in place and include it in validation. ColdLight's
browser-test configuration also has no Tailwind plugin or product CSS setup;
structural behavior tests must not be reported as styling verification.

Live browser observation: after launching with `cargo xtask run-dev`, opening
`http://localhost:1420/ui-demo` in Chrome shows **DevPulse failed to start**,
`Cannot read properties of undefined (reading 'invoke')`. The console traces
`SignalFabric.on` into model/project bootstrap from the root layout. A normal
browser has no Tauri bridge. This is a reproducible limitation of the current
review surface, not evidence of native startup failure. Make the review
fixture render actual presentational components without booting desktop
services; do not add fake-success IPC fallbacks to the product runtime.

Native observation: the backend check passed and the Tauri app subsequently
started. UI Demo was opened through its existing navigation and visually
inspected at the app's default window size. Primary/secondary/ghost/danger,
size and disabled/loading/pressed Button examples render. This is a working
place for the owner to inspect today's subset; it is not the complete family
or feature matrix. The app is left running for that inspection. No 1440/1024
comparison or performance trace has been completed. On WiredFront, the actual
screen showed joined labels (`RecentAnnotatedCollections`, `ProjectsExports`,
`TwitchYouTubeAngryVibers`); trace the existing Tabs/Widget composition and its
styling rather than patch each page with arbitrary spacing. The research did
not change those implementations.

Launcher observation: `xtask` cleanup reported two cargo processes killed as
stale lock holders. Its Windows cleanup matches global process names/patterns
(`xtask/src/zombie.rs`); it needs ownership verification before termination.
The log does not establish that those processes belonged to this workspace.
Record this as a tooling correctness issue, not a normal UI-test prerequisite.

The raw-value count was already documented on 2026-10-24 after restored
debug/VPB code. Recovery and integration must be distinguished: preserve
those capabilities and repair their styling, rather than delete files to
reduce the counter. Historical proof images remain under
`recovered/devpulselabs/docs/proof/`; `traits-chat-1600x1000.png` was inspected.
It shows provider tabs, sessions, conversation, context/inspector and a layered
dark shell. It is a design/history reference, not today's rendered baseline
and not an approved AgentHub board design.

### External research and its application

- [Adobe Spectrum 2 styling](https://react-spectrum.adobe.com/styling):
  the project's cited inspiration really does generate CSS at build time,
  use typed conditions for runtime selection, and restrict component
  customization to preserve visual ownership. Its optimization guidance
  requires extracted CSS and deduplication. Apply those principles in the
  existing Svelte/Style Dictionary pipeline; do not import React or mistake
  the current inline `renderForge` function for a compile-time macro.
- [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/):
  typed tokens, aliases and group inheritance provide an interchange
  contract. Our raw/semantic/component tiers are an architectural choice,
  not a folder structure mandated by that specification.
- [Style Dictionary formats](https://styledictionary.com/reference/hooks/formats/):
  preserve aliases as CSS custom-property references where valid. Filtering
  and transitive transforms require deliberate reference handling; unresolved
  references must fail validation rather than become invisible styling loss.
- [Svelte compiler](https://svelte.dev/docs/svelte/svelte-compiler): external,
  statically generated CSS reduces JS and permits CSS caching. Apply that
  principle to the existing generator and attribute selectors, without adding
  a runtime styling library.
- [MDN SVG use](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/use):
  reusable vector definitions can serve repeated geometry. Favor shared
  symbols/defs for suitable repeated assets; verify styling inheritance and
  accessible names in actual consumers.
- [Browser animation performance](https://web.dev/articles/animations-guide):
  blur/shadow painting can be expensive; profile repainting. Prefer transform
  and opacity for motion. SVG does not make every filter free or guarantee
  hardware acceleration.
- [Reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion):
  preserve information and controls when nonessential motion is reduced.

### Smallest reviewable implementation, after this research

Continue 0s.6/0s.7 in place; do not introduce V2 components or compatibility
aliases. First make the existing generation path discover and validate the
feature files, run before builds, and detect stale output. Then use the
existing `/ui-demo` route as the review surface, with actual ColdLight
components and the actual chat UI adapters. No separate mock implementation.

The first complete slice should show a session row, agent turn and permission
decision across generated surface families, with their local types/tokens.
Retain existing behavior and migrate callers in the same slice. Show site,
page, container and instance inheritance; selected/hover/focus/disabled/error/
loading states; keyboard interaction; long content; light/dark settings where
supported; reduced motion; and contrast. Labels and event handlers must remain
the same when the surface family changes. Retire replaced paths only after
their capabilities are accounted for under the owner's include-before-delete
rule. No visual simplification is implied by moving styling into generated CSS.

Evidence for owner review must include actual before/after renders at 1440
and 1024 wide, computed-style checks for inherited/overridden values, no inline
visual variables on the converted slice, and keyboard tests. Build twice and
compare generated bytes; remove/rename a fixture token to prove orphan and
stale-output detection without deleting product capabilities.

Performance is not yet measured. Record production CSS/JS transfer and parsed
sizes, cold/warm first useful render, a 100-row scroll/selection trace, long
tasks and paint time on this machine. Compare with the current baseline on the
same viewport/hardware; agree a budget from that evidence. Development startup,
history-prefix IO and browser paint are separate measurements. Do not claim
fast startup from warm-cache results or passing generator tests.

AgentHub remains owned by plan 0009 R3b: bundled supervised subprocess,
remote Clyffy provider execution, explicit Codex subscription activation,
authoritative working/waiting/idle observations, prefixed board tables and
durable manual placement, nested history, read-only newest-first playback and
explicit continuation. The thread table prefix repair is implemented; these
runtime/product outcomes are not thereby complete. Its board should compose
the same validated Card/Badge/StatusDot vocabulary and the planned new
BoardColumn. A board page alone cannot demonstrate the runtime requirements.

## Implementation checkpoint — 2026-10-27

The first styling/build/review slice now changes the active implementation.
This is not completion of 0s, the complete UI migration, or AgentHub R3b.

- The existing SD5 entry formats its artifacts before publishing, validates
  destinations and an output inventory, and writes changed files only.
  `ds:tokens:check` is read-only and fails on stale or orphaned output. Orphans
  are reported for consumer review, never automatically deleted. Removed and
  renamed fixture inputs, unchanged mtimes, stale output and invalid outputs
  have regressions. Writes are not claimed to be a filesystem transaction.
- Feature token discovery now reads `domains/<domain>/ui/<name>/<name>.tokens.json`.
  A file may contain only its own namespaced token group. Generated `data-ui`
  CSS and types stay beside the adapter; the generated app barrel loads its
  CSS after ColdLight. Base package generation imports no app module.
- Normal dev/build and Storybook builds generate tokens first. Commit and
  push freshness gates check the actual inputs/outputs; the commit gate also
  runs generator tests. The previous mutating hook no longer races typechecks.
- SessionRow is moved into `chat/ui/session-row/`, with local props and token
  sources. Its selected styling now comes from generated CSS. It remains a
  native button with keyboard activation, disabled behavior and the same
  session-title/time presentation. The old flat import's consumers use the
  new barrel. This is a move and reauthoring, not a removed capability.
- AgentTurn presentation lives in `chat/ui/agent-turn/`, with local types.
  The existing feature still owns state, copy and IPC callbacks. Provider
  option IDs, explicit refusal and cancellation are preserved.
- `/ui-demo` renders these actual adapters, Button and Card across all six
  generated families, including nested glass overrides, long session titles,
  selected/disabled rows, working/permission examples and action feedback.
  The existing Button matrix is retained. Storybook's composition story
  renders this same page without starting Tauri services.
- Browser review exposed a second CSS import in Storybook. It established
  the component layer before Tailwind's base layer, so resets removed button
  padding, radius and disabled dimming. The preview now imports `app.css`
  once. Computed small-button padding is 12px and radius 8px after the fix.
- Button stories retain every story name and now demonstrate the current
  generated API and real Card compositions instead of describing nonexistent
  runtime class generation. Both stories' obsolete slot syntax and Panel's
  obsolete Button prop are repaired. `check:stories` now typechecks the
  previously excluded examples; Storybook builds and a commit hook enforce it.
- ColdLight's local instructions and composition contract now describe the
  same generated-CSS/base-component/feature-adapter ownership. Existing
  unmigrated consumers are identified as remaining work, not endorsed patterns.

Verification recorded during implementation:

| Check | Result |
| --- | --- |
| Generator suites | 31 passed; repeated generation/freshness check reports 106 outputs, zero changes |
| Desktop, ColdLight and Storybook Svelte checks | Each reports zero errors and zero warnings |
| Real-CSS browser adapter tests | 3 passed: keyboard/selected styling, disabled activation, permission/refusal/cancel and Button geometry |
| Chat selection regression suite | 8 passed alongside the 3 adapter tests: 11 browser tests total |
| Generated-CSS hook boundary | 1 real-Git fixture passed: inventory-listed feature CSS qualifies, an unlisted generated filename and authored CSS do not. Freshness remains independently enforced |
| Package boundary tests | 2 passed |
| Production desktop build | Passed; static output written to `dist` |
| Built Storybook review | Passed; observed real composition in Chrome at 1440 and 1024 wide |
| Nested scope check | All six families' nested elevated glass cards compute the same glass fill and 16px radius, without an inline style on the card |
| Responsive layout | Document width remains within both 1440 and 1024 viewports; long titles truncate and controls wrap |
| Full boundary scanner | Still fails: undefined-var 218/176, visual utilities 2386/2298, visual-theme-token 732/732, raw-value 1089/574. No baseline raised |

Logs are under `.userdata/logs/coldlight-*`; built review and screenshots
are under `.userdata/reviews/coldlight/`. These are local evidence, not
versioned product assets. The native window was minimized during follow-up;
the updated native screen was not visually reverified. The standalone built
review was served locally for inspection; no fake Tauri bridge was added.

Remaining work, in order:

1. Finish the base-provider contract (including typed surface scope and
   nested reactive inheritance), and convert the still-inline Text, Heading,
   Spinner and remaining base consumers in bounded, behavior-preserving slices.
   The converted SessionRow root has no inline visual style; its unmigrated
   Text descendants still do. Do not claim a zero-inline whole subtree.
2. Resolve the recorded boundary findings in their owners. Investigate the
   actual WiredFront tab styling, finish Panel/foundation review examples,
   enforce accessibility, and prove light/dark, error, focus and reduced-motion
   behavior. The current six-family matrix is not that complete coverage.
3. Measure production transfer/parse sizes, cold/warm useful rendering and
   100-row scroll/selection/paint behavior on the same hardware. No latency,
   SVG acceleration or paint-performance claim follows from these builds.
4. Complete plan 0009 R3b's runtime/provider/persistence and board work.
   This UI slice does not bundle AgentHub, activate a subscription, execute
   through a remote Clyffy endpoint, or implement the persisted board.

## Goal

Every element's visuals resolve through tiered tokens — primitive → semantic
→ composite → component → preset — applied by **generated CSS keyed on data
attributes**, with per-kind defaults (text never takes a surface), scope
inheritance (site → page → container → instance), and one-off variants
stored with the feature that owns them. No hand-written visual CSS, no inline
visual styles.

## Context (verified 2026-10-10)

**Why text renders as raised cards.** `<Heading>` / `<Text>` default to
`preset="default"` (`components/heading/Heading.svelte:52`,
`components/text/Text.svelte:48`) → `renderForge({ kind, preset })` →
`resolvePresetId("default")` looks up ONE kind-agnostic `INTENT_MAP`
(`visual/intent-map.ts:13-28`) → `neuro-elevated` → `renderforge/render.ts:84-85`
writes inline chains `var(--style-{kind}-{preset}-{axis}, var(--preset-{preset}-{axis}))`.
Verified live: an `h3` computes `background oklch(0.18 0.015 240)`, `12px`
radius, two-layer drop shadow.

**The preset source mixes concerns.** `tokens/src/style-presets.json` — 5,702
hand-authored lines, ~160 presets, each setting ~19 properties: surface
(`background-color`, `border-*`, `box-shadow`, `backdrop-filter`,
`border-radius`, `gradient`, `background-image`) **and** typography
(`font-family`, `font-size`, `font-weight`, `letter-spacing`, `line-height`,
`color`) in the same preset. A text element cannot take a type style without a
surface.

**States are duplicated presets.** `-hover`, `-active`, `-disabled` copies of
each preset instead of state deltas on `data-state` / interaction attributes.

**Feature presets sit in the global file.** `chat-bubble-*`, `chat-mode-pill-*`,
`chat-voice-orb-*`, `button-*` live beside the app-wide presets.

**Inline custom properties block inheritance.** `render.ts` sets visual custom
properties inline on every element. Inline values win over anything inherited,
so a site / page / container value can never reach the element. Scope
inheritance requires visuals to move out of inline styles into generated,
attribute-selected CSS.

**Nothing generates presets.** `collect-preset-styles.mjs`: "Currently a
no-op — style-presets.json is hand-authored". Colocated `tokens.ts` exists for
10 of 97 components; zero features colocate variants. `data-cl-surface` /
`data-cl-text` / `data-cl-frame` are emitted empty (`render.ts:143`).

**The kind contract has no implementations.** `components/_base/types.ts:124-130`
defines `requiredAxes`, `defaultStyleId`, `styleIds`, `slots` — zero
components declare it. MASTER-PLAN's `registry/token-categories.ts`,
`registry/presets.ts`, `registry/resolve-visual.ts`,
`registry/kind-definitions.ts` do not exist at this commit; MASTER-PLAN is
corrected as part of this plan.

## Design — grounded in established practice

### 1. Tiers (DTCG 2025.10)

| Tier | Holds | Source |
| --- | --- | --- |
| Primitive | Raw values only (OKLCH colors, spacing, radii, durations). The only place raw CSS values exist. | `tokens/src/primitives/**` |
| Semantic | Roles aliasing primitives (`color.surface.raised`, `color.text.muted`) | `tokens/src/semantic/**` |
| Composite | DTCG composite types: `typography`, `shadow`, `border`, `transition`, `gradient` | `tokens/src/composites/**` |
| Component | Per anatomy part (`button.root.background`), keyed to `data-kind` / `data-slot` | colocated `tokens.ts` → collected |
| Preset | Named bundles of semantic + composite tokens, **one concern each** | `tokens/src/presets/**` |

### 2. Presets split by concern

Following Material Design 3, which keeps **type roles** (display, headline,
title, body, label × large/medium/small) separate from **color and surface
roles**:

- **Typography presets** — family, size, weight, line height, tracking, text color.
- **Surface presets** — background, border, radius, shadow, backdrop, gradient.
- **State deltas** — not duplicated presets; generated as attribute rules
  (`[data-state="disabled"]`, `[data-hovered]`, `[data-pressed]`,
  `[data-focus-visible]` — React Aria state names).

### 3. Per-kind defaults *(owner-confirmed)*

Each kind definition declares which concerns it accepts and its default per
concern. Text kinds accept typography only — a surface prop does not exist on
them at the type level, so the raised-card bug cannot recur.

| Kind | Accepts | Default |
| --- | --- | --- |
| `text` | typography | `typography.body.medium` |
| `heading` | typography | level-mapped: h1 `display`, h2 `headline`, h3 `title`, … |
| `card`, `panel` | surface + typography | `surface.raised`, `typography.body.medium` |
| `button` | surface + typography + states | `surface.action`, `typography.label.large` |

### 4. Scope inheritance *(owner-confirmed)*

Precedent: **Radix Themes** nests `<Theme>` to re-configure a subtree with the
rest inherited from the parent; **Adobe Spectrum** nests `Provider` the same
way. Mechanism here:

- **Scopes**: site (`:root`), page (route root), container, instance (the
  element itself). A scope is any element carrying ColdLight scope attributes.
- **Attributes** set a concern for everything below: e.g. `data-surface`,
  `data-typography`, `data-accent`, `data-density`.
- **Generated CSS** maps each attribute value to semantic custom properties;
  components only read semantic properties (`background: var(--cl-surface-background)`)
  — never set them inline. Descendants inherit through the normal cascade.
- **Nearest scope wins**: CSS `@scope` proximity resolves nested scopes by DOM
  distance, not source order. Baseline in all major engines since Firefox 146
  (Dec 2025); Chromium 118+ (WebView2).
- **Layer order** (extends MASTER-PLAN's `@layer tokens.*`):
  `tokens.primitives, tokens.semantic, coldlight.scopes, coldlight.blocks, coldlight.exceptions, coldlight.overrides`.

### 5. Feature-colocated overrides

One-off variants live with the feature:
`domains/<domain>/features/<feature>/<feature>.tokens.json` (DTCG), aliasing or
`$extends`-ing global presets. The token build collects them (collector glob
widened beyond `design/components/`) and generates
`@layer coldlight.overrides { [data-feature="<feature>"] … }`. The VPB reads and
writes these same files.

### 6. Renderer

`renderForge` returns data attributes only. All inline visual custom
properties are removed.

## Non-goals

- No new visual values or redesign — existing values are migrated, not changed.
- No Tailwind changes (layout-only boundary already in force).
- VPB UI rebuild — this plan defines the file contract only.
- A2UI catalog generation — separate plan once presets are referenceable by id.

## Phase 0 — the token foundation (found 2026-10-13; comes before Phase 1)

Phases 1–5 assume the token layer underneath is sound. An audit of the build
on 2026-10-13 (every claim below spot-checked in the files) says it is not.

### The established version (what "correct" means here)

- **Format:** DTCG 2025.10 (Format + Color modules, stable). Simple types
  `color`, `dimension`, `fontFamily`, `fontWeight`, `duration`, `cubicBezier`,
  `number`; composites `border`, `transition`, `shadow`, `gradient`,
  `typography`, `strokeStyle`; `{alias}` references.
- **Tiers:** primitive (raw values only) → semantic (role aliases only) →
  component (per anatomy part, colocated) → presets (Phases 1–5).
- **Categories:** each is its own source folder with a primitive and a semantic
  layer, and each is emitted into its own `@layer`:

  | Category | Primitives | Semantic |
  | --- | --- | --- |
  | color | the wheel: hue ramps in OKLCH, neutrals | surface, text, border, accent, signal roles |
  | dimension | space, size, radius, border width | density, control sizes |
  | typography | families, weights, fluid size scale | type roles (Phase 1) |
  | elevation | shadows, z-index | raised / overlay / modal |
  | opacity | steps | disabled, scrim |
  | motion | durations, easing curves | transitions by intent (enter, exit, emphasize) |
  | interaction | state-layer opacities, focus ring | hover / focus / pressed / dragged / selected / disabled |

  Reference values: Material 3 state layers hover 0.08, focus 0.10, pressed
  0.10, dragged 0.16; durations 50–1000 ms; seven easing curves
  (AndroidX `StateTokens.kt` / `MotionTokens.kt`).
- **The color wheel:**
  - Generated from hue angles in OKLCH with a **chroma curve per step**: chroma
    peaks mid-ramp and tapers at the light and dark ends, so the steps stay
    displayable.
  - Emitted as `oklch()`.
  - Any sRGB fallback is gamut-mapped by the CSS Color 4 method (reduce chroma,
    keep lightness and hue), never clipped to grey.
  - Composites (shadows, gradients) alias the same color tokens as solids.
- **Pipeline:**
  - The generators run inside `pnpm ds:tokens:build`.
  - Style Dictionary emits each category.
  - Composites become CSS shorthands.
  - Nothing visual is hand-written outside it.

### What the build does today

- **Color wheel:**
  - Chroma is constant per hue across all 11 steps (`generate-scales.mjs:89-96`),
    so 270 of 440 ramp stops are outside sRGB.
  - The hex fallback (`dtcg-emit.mjs:62-80`) collapses colors to grey
    (purple-50 → `#f5f5f5`).
  - Shadows and gradients use that gamut-mapped hex, so they don't match their
    hue's solid tokens.
  - The generator is not in the build: no script runs it.
- **Interaction:**
  - Four tokens exist and none is focus.
  - All four are corrupt: `oklch(1.0032 0.0305 28.88 / α)` was meant to be
    white (`semantic/interaction.css:7-10`).
  - Hover and active actually use `filter: var(--hover-filter)`, which is
    defined nowhere.
- **Motion:**
  - The primitives exist (`--duration-*`, `--easing-*`).
  - Semantic transitions are literals, and they are exploded into junk
    properties such as `--transition-fade-duration-value: 150`.
- **Never emitted:** 132 tokens (z-index, opacity, border widths, wizard,
  chat). Components use some of them anyway (`--border-width-thin` × 15).
- **Invalid gradients:** 30 are invalid CSS — `linear-gradient(135, …)`, a
  unitless angle (`primitives/gradient.css`).
- **Presets:**
  - Two sources hold identical paths, so 1211 leaves collide.
  - They contain 2404 literal values and 104 aliases.
- **`src/app.css`:**
  - An unlayered, hand-written semantic layer of 28 properties.
  - It includes the button-primary shims, and it overrides generated tokens.
- **Dead or stale pieces:**
  - The 10 component `tokens.ts` files are never ingested.
  - `elevation.css` outputs are stale but still imported.
  - `claude.css` is emitted but not imported.
  - `modes/light.tokens.json` is orphaned.

### Implementation steps

`SD` = `interfaces/desktop/scripts/build/styledictionary/`. Each step touches at
most 5 hand-written files (generated outputs not counted) and stops for
approval.

Every "deleted" below is a consolidation: the content moves into the one
source first, and nothing is removed until that row's check proves the kept
source covers all of it, and the owner OKs that removal (owner rule
2026-10-19: dead or duplicate code stays until its purpose is included).

**Every step runs the same checks:**

- `pnpm ds:tokens:build`, including the verify gate from 0b.1 onward;
- `pnpm check` with 0 errors, and Biome clean;
- on the running app over CDP, a computed-style snapshot of a fixed set of
  elements (button, card, text, heading, badge, status bar, Welcome panel)
  before and after. Any difference the step did not intend fails it.
- screenshots of the dashboard and Welcome.

#### 0a — Faithful color

| Step | Change | Files | Done when |
| --- | --- | --- | --- |
| 0a.1 | The generator runs as the build's first step. Composites stop going through hex: shadow and gradient transforms emit `oklch(L C H / a)` from the token's components. Numeric gradient angles get `deg`, and radial gradients are emitted as `radial-gradient`. The hex fallback uses real CSS Color 4 gamut mapping (binary search on chroma, lightness and hue kept, ΔE_OK 0.02), never C = 0. The two no-op collector steps stay until 0s.7 retires them (their jobs move into the one source). | `SD/build.mjs`, `SD/dtcg-emit.mjs`, `SD/sd.config.mjs` | Zero hex values in `styles/`; all 54 gradients parse (lightningcss 1.30.2, already installed); live shadow and gradient computed values are `oklch(...)` |
| 0a.2 | **The wheel.** Each hue's `chroma` becomes its peak. Each step takes `min(peak, the largest chroma sRGB can show at that L and H)`. A per-hue `chromaCurve` override is data in the hue table, for tuning without code. The generator prints a gamut report: per ramp, the stops fitted and how far chroma moved. | `SD/generate-scales.mjs` | Report: 440/440 stops in sRGB; a before/after diff proves every stop that was already displayable is byte-identical |

#### 0b — Clear categories, everything emitted

| Step | Change | Files | Done when |
| --- | --- | --- | --- |
| 0b.1 | *Partly done 2026-10-22 (`e65ee444`): the groups no file took are routed (border widths per main `d432e775`, animation, opacity, z-index, glass-blur, gradient-duration, scrollbar-size, chat, wizard), and the CSS barrel is generated from the config's file lists (`claude.css` is now imported). Remaining:* Tier comes from the source's top folder (`primitives/`, `semantic/`, `presets/`, `components/`). Category comes from the second folder, through one table. Output is generated per category as `styles/{tier}/{category}.css`, replacing the hand-kept prefix lists, and the CSS barrel is generated from the same table. A token in an unmapped folder fails the build. New gate `verify-tokens.mjs`, run by the build: (1) source leaves = emitted variables; (2) every `var(--x)` without a fallback in `src/**` resolves to an emitted or locally declared property; (3) every emitted declaration parses; (4) the gamut report. Stale `elevation` outputs deleted. | `SD/sd.config.mjs`, `SD/build.mjs`, new `SD/verify-tokens.mjs` | The 132 missing tokens are emitted; `--border-width-thin`, `--chat-*` and `--outline-offset-md` resolve live; `--hover-filter`, `--active-filter` and `--focus-ring` are reported, and 0b.3 removes them |
| 0b.2 | **Color semantics alias primitives.** In text, signal and accent, a literal equal to a ramp stop becomes that alias. A literal within ΔE_OK 0.02 of one becomes its alias, and each such change is listed in the log. Any other literal becomes a named primitive in the generator, then is aliased. The gate gains: zero literal values in the semantic tier. | `semantic/text`, `semantic/signal`, `semantic/accent` token files, `SD/generate-scales.mjs`, `SD/verify-tokens.mjs` | Semantic color is 100% aliases; the computed-style snapshot is unchanged, apart from the logged ≤0.02 moves |
| 0b.3 | **Interaction and motion.** State-layer color aliases `color.white` (fixes the corrupt pink L 1.0032). Opacities become `opacity` primitives with ColdLight's existing values: hover 0.059, pressed 0.102, selected 0.149, disabled 0.031; focus is new and takes 0.102, matching pressed, as Material 3 does. Focus-ring tokens (width, offset, color) alias the existing border-width, outline-offset and accent primitives. `render-base.css` reads these tokens in place of the undefined `--hover-filter` and `--active-filter`. Semantic transitions alias the `duration` and `easing` primitives. | `semantic/interaction`, `semantic/motion` token files, `SD/generate-scales.mjs` (opacity), `renderforge/render-base.css` | Live: computed hover, focus-visible and pressed values on a button; zero undefined variables reported by the gate |

#### 0c — Composites, one source, nothing hand-written

| Step | Change | Files | Done when |
| --- | --- | --- | --- |
| 0c.1 | `typography`, `border` and `transition` stop expanding. They use Style Dictionary 5's built-in `typography/css/shorthand`, `border/css/shorthand`, `transition/css/shorthand` and `strokeStyle/css/shorthand`. The 104 split properties (`…-duration-value`, `…-components`) become one shorthand each, and their consumers are renamed, in batches if more than 5. | `SD/sd.config.mjs` + consumers | Zero variables ending `-value`, `-unit` or `-components`; every shorthand parses |
| 0c.2 | *Superseded by 0s (owner 2026-10-22).* **One preset source:** `tokens/src/presets/*.tokens.json` (DTCG, one file per family, as in the tier table). Measured: those files hold 1211 leaves, identical to `style-presets.json` with zero value conflicts; only the 86 `button-*` leaves are missing. Those move into a new `presets/button.tokens.json`. `style-presets.json`, `generate-style-presets.ts` and `enrich-presets.mjs` are deleted. | new `presets/button.tokens.json`; delete the 3 | The emitted `--preset-*` set is identical (diff) |
| 0c.3 | *Superseded by 0s.2.* The third copy, `visual/presets/*.ts`, is read only by `presets/catalog.ts`. The catalog reads ids and labels from the generated manifest instead, and the TS value modules are deleted. | `presets/catalog.ts`; delete `visual/presets/*` | `pnpm check` 0 errors; catalog lists the same ids |
| 0c.4 | **`app.css` hand-written layer out.** The `--accent-{role}-*` aliases (33 uses) are generated as semantic color role aliases, so consumers don't change. The 7 button-primary shim values move into `presets/button.tokens.json`. The `:root` block is deleted, leaving `app.css` with imports and layout only. | `src/app.css`, the semantic role token file, `presets/button.tokens.json` | Snapshot unchanged for the primary button and accent consumers |

#### 0d — Component tokens; the status bar as an app-shell component

| Step | Change | Files | Done when |
| --- | --- | --- | --- |
| 0d.1 | *Superseded by 0s.3–0s.5: component tokens are colocated `.tokens.json` files the build globs.* `collect-component-tokens.ts` reads every `src/lib/design/components/*/tokens.ts` and `src/lib/layouts/**/tokens.ts` and writes `tokens/src/components/<kind>.tokens.json`. Style Dictionary emits `styles/components/<kind>.css` with `--<kind>-<part>-<prop>` in `@layer tokens.components`, which brings the 10 existing files to life. `Badge.svelte` is the first consumer. | `SD/collect-component-tokens.ts`, `SD/sd.config.mjs`, `components/badge/Badge.svelte` | Every key in every `tokens.ts` is emitted; badge computed values come from `--badge-*` |
| 0d.2 | The status bar becomes `layouts/app/status-bar/`: a `StatusBar.svelte` shell plus `status-bar.tokens.ts`, and `segments/<name>/` folders holding a `Segment.svelte` and its own `tokens.ts`. Variants are `data-state` (ready, loading, failed, pending). Each segment's `<style>` reads only its generated variables, with no literal values. First step: the shell plus the subsystem segment. | shell, its tokens, subsystem segment and tokens, `Frame.svelte` | One line at 1280 and 1920 px (no "Turso (system)" wrap); `scrollWidth <= clientWidth` (no scrollbar); VRAM text not clipped; when space runs out, groups collapse to dot + icon (container query), with the full detail in the existing tooltip |
| 0d.3 | The remaining segments (connection, brain, VRAM, uptime/version), in batches of 5 or fewer. The old `StatusBar.svelte` and `SubsystemBadge.svelte` are deleted. | segment folders | Zero literal colors or sizes in `status-bar/`; screenshots |

#### 0s — The styling model, rewritten *(owner rulings 2026-10-22)*

> "we merge them to one clear source that is grounded in advance best
> practices for colocated styling and svelte"
>
> "rewrite it while in pre-release to align with best practices and how real
> world advance senior dev would approach this ensuring consistency and
> extending what is right and reading the full code to rewrite and align"

Supersedes 0c.2, 0c.3, 0d.1 and 0a.1's collector deletion. It realises
§1–§6 and Phases 1, 3 and 5 as one model, and it unparks PL-001 and PL-007
(`packages/coldlight/PARKING-LOT.md`).

##### What the full read found (2026-10-22)

These come from two inventories: every component folder (93) and block (21),
and every call site in the app (2,579 ColdLight tags in 193 files).

- **Most look props do nothing.**
  - Text `color` is used 753 times but is not a prop, so it lands as an HTML attribute.
  - Badge `variant` (180) and `fillStyle` (41): every badge renders the same `neuro-elevated` look.
  - InlineMessage `tone` (35): `TONE_PRESETS` is declared and unused, so 29 error messages look like info.
  - Also inert: Callout `variant` (25), Card `variant` (9), Widget's six axis props (24 widgets), the stories' Button `intent` (27).
  - Only `preset`, Spinner `tone`, StatusDot `status` and the SVG/Stat `accent` change anything.
- **Five names for "which look":** `preset`, `variant`, `tone`, `intent`, and a `style` string (7 chat components).
  - `variant` means eight unrelated things: severity, surface, role, layout, marker, shape, line, brand.
  - `preset` mixes intents (`primary`, `danger`) and materials (`glass`, `flat`), which collapse onto about five looks through `INTENT_MAP`. Unknown values fall back silently.
- **Size:** 27 of 57 components declare `size` and ignore it. Where it works, it is a per-file Tailwind class map, on six different scales.
- **State:**
  - No component passes `state`. Hover, disabled, selected and open are Tailwind patches or missing.
  - The generated `-hover` / `-active` / `-disabled` preset tokens are unreachable, and `RenderState` has no `hover`.
- **Families are looked up by preset id, not by kind.** As a result:
  - no component gets the overlay family, so glass never blurs;
  - only Button gets the interactive family.
- **Parts and layers:**
  - One `renderForge` call per component; parts carry `data-kind` without styling, so opacity compounds down the tree.
  - Floating parts (select, combobox, menus, date pickers) have no surface.
  - Hard-coded Tailwind visuals inside components override presets, because utilities outrank `layer(components)`.
- **How the app compensates:**
  - 455 inline visual styles;
  - 101 visual `:global` rules;
  - 69 visual Tailwind classes on ColdLight components;
  - 88 variable names defined nowhere.
  - `{...rest}` order differs: Text, Button and Badge drop a caller's `style`, while Card and the message components let it wipe the preset.
- **The dependency runs both ways, and theming is ad hoc.**
  - ColdLight reads tokens and attributes the app defines (`--accent-primary-*`, `--accent-service-*`, `[data-layout="chat"]`).
  - The Provider is mounted nowhere.
  - Theming is per-route CSS in `app.css` plus about ten private local-accent properties.
- **Dead metadata:**
  - the `@defaults` / `@styleIds` annotations (84 files);
  - schemas that contradict the props (Button and Card `variant`);
  - `KindName`, which misses 35 rendered kinds;
  - `VisualAxisProps`, which no component reads.

##### The model

**1. Two dimensions of look (PL-001 unparked).** A *family* is a visual
language: neuro, glass, retro, chrome, flat, stark. A *role* is what the
element is for.

- **Family is a scope.**
  - `data-surface="<family>"` is set by the Provider at the root and by any container (§4, decision 2), and a component may set it on itself through its `surface` prop.
  - Switching a family restyles a whole subtree consistently. This is the pattern of Radix Themes (`<Theme>`) and Spectrum (`Provider`) nesting.
- **Role is the component's prop.**
  - A family defines every role: today's six family variants elevated / deep / minimal / solid / glow / muted are the surface roles.
  - The component's `variant` picks a role, and the family in scope supplies its values.
- **Chat is not a family.** Its 14 golden patterns are the chat feature's own looks, colocated with it (§5).

**2. One prop vocabulary for every component.** These are the only props
that select a look:

| Prop | Means | Values | Applies to |
| --- | --- | --- | --- |
| `variant` | role / emphasis | actions: `primary` `secondary` `ghost` `danger`; surfaces: `elevated` `deep` `minimal` `solid` `glow` `muted` | per category, closed per kind |
| `tone` | status colour | `neutral` `accent` `informative` `positive` `notice` `negative` (Spectrum's six, already Badge's) | badge, alert, callout, inline message, banner, toast, spinner, status dot, text |
| `fillStyle` | how a tone fills | `bold` `subtle` `outline` (Spectrum) | status kinds |
| `size` | dimensions | `xs` `sm` `md` `lg` `xl` (`visual/sizes.ts`) | sized kinds; pixel-geometry kinds (avatar, gauges) keep numbers |
| `role` | type role (decision 1) | Material 3 display / headline / title / body / label × L/M/S, plus `code` and `stat` | text, heading, label |
| `surface` | family for this subtree | the six families | any kind (a scope of one) |

`preset`, `intent`, the chat `style` string and the eight axis props leave
the API. Text's 753 dead `color=` become `tone=`.

**3. One colocated source per kind.**

- `components/<kind>/<kind>.tokens.json` (DTCG 2025.10) holds the kind's parts (from its anatomy) and, per part, the properties that alias semantic roles: `card.root.background = {surface.role.background}`. It also holds:
  - **variants** (role per variant),
  - **sizes** (dimension tokens per size),
  - **tones** (semantic tone tokens per part),
  - **defaults** (`$extensions["com.coldlight"].defaults`),
  - **accepted concerns** (§3).
- Per-family overrides for a kind live in the same file, as `<kind>.family.<family>.<part>.<prop>`. This is how RENDERFORGE.md P2, "fork one (kind, preset, axis)", stays possible without inline chains. It is also where the March per-kind looks go (decision D5).
- Variants share values through `$extends` (§6.4, `SD/preprocess-extends.mjs`).
- **The build generates both outputs from that file:**
  - CSS: `styles/components/<kind>.css` in `@layer coldlight.components`, selectors on `[data-kind][data-slot][data-variant][data-size][data-tone]`, scoped per family with `@scope ([data-surface="<f>"])`;
  - TypeScript: the kind's variant, size and tone unions and defaults, which the component's props use. Nothing is hand-declared twice.
- **Families:** `tokens/src/presets/<family>.tokens.json` define each family's roles. They are emitted as role custom properties under `[data-surface="<family>"]`, with neuro as the root default (today's `default` → neuro-elevated).
- **The pattern is recipes:** Panda / Chakra slot recipes (base + variants + sizes + defaultVariants + compoundVariants, one per part) and Spectrum S2's style macros. Unlike those, which are TS, ColdLight authors them as DTCG, so the VPB and token tools read and write them.

**4. States are attributes.**

- Behaviors set React Aria's state attributes: `data-hovered`, `data-pressed`, `data-focus-visible`, `data-selected`, `data-disabled`, `data-open`.
- The kind's tokens file gives state deltas, emitted as attribute rules (§2, Phase 3).
- Interaction colour comes from Material 3 state layers (0b.3). This fixes PL-007 and the dead `-hover` / `-active` copies.

**5. The renderer emits attributes only (§6, Phase 5).**

- `renderForge` stays a pure, framework-free function (RENDERFORGE.md P1). It returns `data-kind`, `data-variant`, `data-size`, `data-tone` and, when given, `data-surface`.
- Generated CSS does the rest:
  - no inline custom properties;
  - no `KIND_FAMILIES`, no `data-cl-*` family markers;
  - no `INTENT_MAP` (a component's roles are its tokens file).
- TRUTH.md §3 moves `data-variant` / `data-size` / `data-tone` from Tier 3 (component-private) to Tier 1 (framework vocabulary).

**6. Component rules, all kinds.**

- **Parts:** every part is styled by `data-slot` rules from its kind's file, with no Tailwind visuals in components. Floating parts get the surface their tokens give.
- **Overrides:** `class` is layout only (Tailwind boundary, 0e). Each component spreads `{...rest}` before its own attributes, so a caller cannot replace its visuals; looks change through props and tokens.
- **Kind names:** `KindName` is generated from the component folders.
- **The folder is the component:** `Kind.svelte` + parts, `kind.tokens.json`, `kind.types.ts` (imports the generated unions), `index.ts`, `Kind.test.ts`, `Kind.stories.svelte`.
- **Direction:** ColdLight reads nothing the app defines. App accents such as `--accent-service-*` become a `data-accent` scope (§4).

##### Decisions for the owner

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | PL-001: family from scope, role from the component | Yes (above) |
| D2 | `tone` uses Spectrum's six for every status kind | Yes; Badge already does. InlineMessage's info/success/warning/error/help and Spinner's default/muted/… map onto them. |
| D3 | Dead props start working (Text `color`→`tone` 753, Badge 180, InlineMessage 35, Callout 25) | Yes: the intended look appears; each batch is shown before/after |
| D4 | One size scale `xs`–`xl`; Text and Heading move from `size`/`weight` to type roles, mapped from what they render today | Yes |
| D5 | March per-kind looks become `<kind>.family.<family>` overrides, one kind per step, emitted only after a side-by-side OK | Yes; consistent with "looks unchanged" until each is approved |
| D6 | RENDERFORGE.md P2/P5 and TRUTH.md §3 are rewritten to the attribute model (P2's capability is kept by family overrides) | Yes |

**Owner, 2026-10-22: D1–D6 approved as recommended.**

##### Steps

Each step touches ≤ 5 hand-written files; generated outputs and codemodded
call sites count as one batch. Every step runs the Phase 0 checks plus a
computed-style snapshot against a saved baseline (Button's:
`scratchpad/button-baseline.json`, 4 presets × 3 states).

| Step | Change | Done when |
| --- | --- | --- |
| 0s.1 | Measure the March per-kind looks | *Done:* report below |
| 0s.2 | Family DTCG files are the one preset source; the catalog is generated from them | *Done:* `efdd9820`; 1297 variables identical; VPB lists 50 |
| 0s.3 | The build resolves `$extends` and reads colocated files | *Done:* `fd8ca972`; output byte-identical |
| 0s.4 | *Done 2026-10-22 (`f8af043b`, `98a91239`, 0s.4b):* **The kind-file contract and its generator.** `kind-css.mjs`: base / variant / size / tone / state sections, validated at read; each token becomes `--<kind>-<property>` set by its section's selector, and one rule on the kind reads them; `accepts` filters what a variant inherits from a family role (render-base's concerns, motion universal), while the kind file's own tokens always apply. Button: `button.tokens.json` has the four looks as variants (primary `$extends` glass-deep, secondary neuro-minimal, ghost flat-minimal, danger stark-glow, each plus its own differences; primary takes the palette role the app.css shim used to patch in), sizes own the label type, `state.disabled` dims. The unused `destructive` look and the hand states stay as data (`$extensions … unused`). `Button.svelte` spreads `styleAttrs` (no inline style, layout classes only); `preset` → `variant` with generated `ButtonVariant` / `ButtonSize` / `BUTTON_*`; codemod: 360 call-site attributes in 99 files. | *Met:* 18 of 22 emulated cases identical; the 4 disabled cases differ by the dimming `disabled:opacity-50` meant and never applied (`useButton` sets `aria-disabled` / `data-disabled`, never `disabled`); 123 live Buttons on 8 routes identical to the baseline |
| 0s.5 | *Done 2026-10-22:* **Attributes-only renderer and the family scope.** `styleAttrs` is the attributes-only renderer (0s.4); the inline `renderForge` serves the kinds not yet moved until 0s.9. `surface-scopes.mjs` reads the families from the preset files (a file naming no surface role, chat, is not one) and emits `styles/scopes/surface.css` in `@layer tokens.scopes`: per family, `[data-surface="<family>"]` sets `--surface-role-<role>-<axis>` to that family's presets (6 families × 6 roles × 17 axes); neuro, the build's `SURFACE_DEFAULT`, is also on `:root` until the Provider (P0) writes the attribute. Custom properties inherit, so the nearest scope wins without `@scope`. `renderforge/generated/surfaces.ts` gives `SurfaceFamily` / `SurfaceRole`, and `styleAttrs`'s `surface` takes `SurfaceFamily`. The app.css `--preset-button-primary-*` shim no longer has a reader; it retires with 0s.9. | *Met:* Button 22/22 cases identical to 0s.4; 123 live Buttons identical; no element reads `--surface-role-*` yet (only the scope file names them); live: root = neuro, a glass subtree = glass, stark nested in glass = stark |
| 0s.6 | *In progress. Actions done 2026-10-22: button (0s.4), toggle (`7aadd3de`), toggle-group; there is no link component. Surfaces done: card with its callers Widget and KnowledgeCard (owner 2026-10-22: Widget's never-drawn `surface="glass-deep"` now draws; `depth`/`glow`/`bevel` stay accepted, undrawn), dialog, popover, sheet, tooltip. Kind files name the part they style (`slot`) and style other parts (`part.<slot>`).* Kind files name a role (`$extensions … role`) to read the family scope; old family presets become `surface` + `variant` (glass → glass + deep, stark → stark + glow, flat → flat + minimal, matte → neuro + solid, default → elevated).* **Kinds by category, ≤ 5 per batch, with their call sites.** Actions (button done, toggle, link); surfaces (card, widget, dialog, popover, sheet, tooltip); status (badge, alert, callout, inline message, banner, spinner, status dot); text (text, heading, label: roles, `tone`); inputs; navigation; data display. Each batch: the kind file (from `tokens.ts` + today's computed look), props to the vocabulary, a codemod for its call sites (e.g. Button `preset=`→`variant=`; Card `preset="glass"` → `surface="glass" variant="deep"`), annotations removed. | Snapshot unchanged except D3's intended looks, shown before/after |
| 0s.7 | **Feature looks to their features.** Chat's 14 patterns → `domains/chat/**/<feature>.tokens.json` (§5); blocks (Widget, KnowledgeCard, SubsystemTile) on the vocabulary; the app accents → `data-accent` | Chat snapshot unchanged; zero `chat-*` presets in the global set |
| 0s.8 | **March looks (D5),** one kind per step, side by side | Owner OK per kind |
| 0s.9 | **Retire what the model replaced,** each with proof and the owner's OK (2026-10-19 rule): the inline chain, `KIND_FAMILIES`, `derive-kind-families.mjs`, `INTENT_MAP`, `visual/presets/*.ts`, `style-presets.json`, `generate-style-presets.ts`, `enrich-presets.mjs`, the three collector stubs, `tokens.ts`, `VisualAxisProps`, the duplicate `CL/presets/` / `CL/visual/` modules. ADR-001, RENDERFORGE.md, TRUTH.md, `PRESET_SYSTEM.md` and `TOKEN_PIPELINE.md` rewritten to this model. | Zero inline visual custom properties in the live DOM; each token has one definition site (`verify-tokens.mjs`) |

App-side cleanup (the 455 inline styles, 101 `:global` rules, 88 undefined
names, native controls) follows kind by kind as each ColdLight kind can
express what the app hand-rolled. It is tracked in 0d / 0e and plan 0004.

#### 0s.1 report — March per-kind looks (measured 2026-10-22)

Source: `component.json` → `style` at `1f85fe35^` (398 entries). For each family intent: the look most kinds shared, and each kind that had its own, with the axes that differ from the shared look.

- **`default`**: 61 of 77 kinds share one look; 16 differ.
- **`glass`**: 59 of 77 kinds share one look; 18 differ.
- **`flat`**: 64 of 77 kinds share one look; 13 differ.
- **`matte`**: 60 of 77 kinds share one look; 17 differ.
- **`stark`**: 79 of 79 kinds share one look; 0 differ.

**Kinds with a look of their own** (intent and the axes that differ):

- `accordion`: default (backgroundBlur, backgroundColor, border, borderRadius, color, shadow, transition)
- `alert`: glass (backgroundBlur, backgroundColor, color); flat (backgroundColor, border, color); matte (backgroundBlur, backgroundColor, borderRadius, transition)
- `alert-dialog`: default (shadow); glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border, color, shadow, transition); matte (backgroundBlur, backgroundColor, border, borderRadius, shadow, transition)
- `avatar`: default (shadow); glass (backgroundBlur, backgroundColor, color); flat (backgroundColor, border, color); matte (backgroundBlur, backgroundColor, border, borderRadius, transition)
- `badge`: default (shadow); glass (backgroundBlur, backgroundColor); flat (backgroundColor); matte (backgroundBlur, backgroundColor, borderRadius, transition)
- `calendar`: glass (backgroundBlur, backgroundColor, color); flat (backgroundColor, border, color); matte (backgroundBlur, backgroundColor, border, borderRadius, transition)
- `callout`: default (shadow); glass (backgroundBlur, backgroundColor, color); flat (backgroundColor, border, color); matte (backgroundBlur, backgroundColor, borderRadius, transition)
- `card`: glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border, color); matte (backgroundBlur, backgroundColor, border, borderRadius, shadow, transition)
- `checkbox`: default (backgroundBlur, backgroundColor, borderRadius, color, shadow); glass (backgroundBlur, backgroundColor, color); flat (backgroundColor, border, color); matte (backgroundColor, border, color, transition)
- `code`: default (backgroundBlur, backgroundColor, borderRadius, color); glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border); matte (backgroundColor, border, color, transition)
- `collapsible`: default (backgroundBlur, backgroundColor, border, borderRadius, color, shadow); glass (backgroundColor); flat (backgroundColor, color); matte (backgroundBlur, backgroundColor, borderRadius, transition)
- `combobox`: default (backgroundBlur, backgroundColor, borderRadius, color); glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border, color); matte (backgroundColor, border, color, transition)
- `contextual-help`: glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border, color, shadow); matte (backgroundBlur, backgroundColor, borderRadius, transition)
- `dialog`: default (shadow); glass (backgroundBlur, backgroundColor, color, shadow); flat (backgroundColor, border, color, shadow, transition); matte (backgroundBlur, backgroundColor, border, borderRadius, shadow, transition)
- `heading`: default (border, shadow, transition); glass (border, shadow, transition); matte (border, shadow, transition)
- `kbd`: default (shadow)
- `label`: default (backgroundBlur, backgroundColor, border, borderRadius, color, shadow, transition); glass (backgroundBlur, backgroundColor, border, borderRadius, color, shadow, transition); matte (backgroundColor, border, color, shadow, transition)
- `link-preview`: default (shadow); glass (shadow); matte (shadow)
- `loading-overlay`: default (border, shadow); glass (backgroundBlur, backgroundColor, border, color, shadow); matte (border)
- `toaster`: default (shadow); glass (shadow)

**One-off intents:** `badge-ember-glow`, `badge-glass-label`, `button-danger`, `button-ghost`, `button-primary`, `button-secondary`, `button-voice-active`, `chat-bubble-ai`, `chat-bubble-system`, `chat-bubble-user`, `tabs-chrome`.

**Owner decisions on this report (2026-10-22):** first "variants, looks unchanged"; then, when asked how to name them, "rewrite it … to align with best practices". The rewritten model above places the March looks as per-kind family overrides (D5), each emitted only after a side-by-side OK, so today's looks stay unchanged until then.

#### 0e — Tailwind back to layout only

| Step | Change | Done when |
| --- | --- | --- |
| 0e | `@theme` emits only layout namespaces (spacing, breakpoints, containers). This fixes `--text-primary` landing in Tailwind's font-size namespace. The 43 visual utility classes in markup (`bg-teal-…`, `text-purple-…` and similar) move to ColdLight tokens and attributes, in batches of 5 or fewer. | Zero visual Tailwind classes (grep gate); snapshot unchanged |

**Order:** 0a.1 → 0a.2 → 0b.1 → 0b.2 → 0b.3 → 0c.1 → 0s.1 … 0s.9 → 0c.4 →
0d.2 → 0d.3 → 0e. 0s.1–0s.5 are done (2026-10-22). 0s.6 onward can run before 0a/0b (their
generated CSS is per kind), except state colours, which wait for 0b.3's
interaction tokens; until then a kind's states keep today's values. Then Phases 1–5 below. The dashboard rebuild (plan
0001, slice 2) starts after 0c, on the cleaned tokens. Out of scope:
`modes/light.tokens.json` (light theme is its own later phase).

**The one owner decision (0a.2):** the recommendation is to fit each step
to the largest chroma sRGB can show, capped at the hue's current chroma. That
leaves every color a normal screen can display exactly as it is, and changes
only the out-of-range steps, which browsers already clip today (and clipping
shifts the hue). The alternatives are a fixed taper curve, or keeping the
wider colors for wide-gamut displays behind `@media (color-gamut: p3)`.

## ColdLight's package boundary (owner question 2026-10-18)

> "what is the real world advance practices and methods to do this right
> during pre-release not just rushed or fasted solution but the actual proper
> path"

**Why now.** SvelteKit 3 removes `$lib` for `#lib`, which is Node subpath
imports (plan 0001 L3). Node resolves `#…` against the nearest
`package.json`, and `src/lib/design/package.json` (`@devpulse/coldlight`
0.2.1) is that file for every ColdLight module, so their `#lib` imports
cannot resolve. That file declares a package (name, version, `exports`,
peer dependencies, MIT licence) but the package does not exist:
`pnpm-workspace.yaml` lists only `interfaces/desktop` and `scripts/docs`,
and nothing imports `@devpulse/coldlight`. It only changes resolution.

**ColdLight imports the app in 16 files**, against your locked rules
(`docs/platform/Desktop.md` §1.1.1: `ui/` imports only `util` and ColdLight,
only `feature/` wires `data-access`; `COMPOSITION-CONTRACT.md`: adapters
never import state; `design/CLAUDE.md` ADR-001: ColdLight is the bottom
layer). By library type:

| Kind | Files | Proper home |
| --- | --- | --- |
| Presentational, typed by a domain contract | the 8 knowledge cards (`KnowledgeEntry` + payload types), `CommunityFeedList` (`FeedItem`) | the domain's `ui/` (`domains/app/knowledge/ui/`, `domains/app/community/ui/`), exported through its `index.ts`; they compose ColdLight primitives |
| Smart, wired to state | `KnowledgeDeck`, `KnowledgeTerm`, `ClyffyKnowledgeNudge` (knowledge state), `LatestUpdateCard` (updates state) | the domain's `feature/`, with a `ui/` split where the visual is reused |
| A ColdLight component reaching into a domain | `LoadingBlock` dynamically imports Clyffy's `LoadingContentCard` | inversion: a `content` snippet prop; the caller passes the Clyffy card (Svelte 5 snippets) |
| A ColdLight prop typed by app state | `chat-sidebar/types.ts` takes `ChatMode` from `sys/runes/global` | inversion: ColdLight owns the prop contract; the app's rune imports it |
| App infrastructure | `TokenDebugOverlay` (IPC `commands`, logger) | `lib/sys/debug/` |

### What established projects do

- **Internal packages in a workspace** (Turborepo "internal packages",
  pnpm workspaces): the design system is a workspace package the app
  depends on with `workspace:*`. Just-in-time form: `exports` point at
  source, the app compiles it, no build step; inside the package, Node
  subpath imports (`#…`), supported by TypeScript 5.4+, instead of path
  aliases. For Svelte, `exports` carry the `svelte` condition (SvelteKit
  packaging docs). The dependency direction is then enforced by the
  package graph: the design system cannot import the app because the app
  is not its dependency.
- **Node's rules make this the only clean form**: `imports` are "private
  mappings that only apply to import specifiers from within the package
  itself", keys start with `#`, targets stay inside the package (or name an
  external package), and self-reference works only through `exports`.
- **Library-type boundaries** (Nx `enforce-module-boundaries`): `type:ui`
  depends only on `ui` and `util`; `type:feature` on `feature`, `ui`,
  `data-access`, `util`. Same rule as your Desktop.md.
- **Presentational / container split**: presentational components take
  data and callbacks through props and have no dependencies on the rest of
  the app; containers fetch and pass. In Svelte 5 the container passes
  markup as typed snippet props.
- **Enforce first, then fix** (dependency-cruiser and Nx adoption reports):
  turning a boundary rule on surfaces every existing violation; a known
  list that may only shrink keeps the refactor honest and stops new ones.
- **Move with tooling, verify by compiling**: `ts-morph` `SourceFile.move`
  rewrites relative imports in the moved file and its importers (`.ts`
  only; `.svelte` specifiers are rewritten from the move map), `git mv`
  keeps history, and svelte-check, the build and the live page sweep prove
  it.

### The path

| # | Outcome | Check |
| --- | --- | --- |
| C0 | Boundary rule first: an architecture test fails when ColdLight imports `domains/`, `sys/`, `layouts/`, `devtools/` or `routes/`; the 16 are its known list, which may only shrink | the test passes on today's tree and fails on a seeded new import |
| C1 | The 16 resolved by library type (table above), importers go through each domain's `index.ts`; the known list is empty and the rule is absolute | svelte-check; tests; live: knowledge cards, community feed, latest card, loading block, chat sidebar |
| C2 | ColdLight becomes a real internal package (ruling below): `exports` with `types` / `svelte` / `default` conditions on source, its own `#coldlight/*` imports, its token pipeline and Storybook with it; the app depends on `@devpulse/coldlight: workspace:*` and imports `@devpulse/coldlight/...`; tool paths follow (Tailwind `@source`, lefthook globs, coldlight verify/docs, typedoc, Biome overrides, preflight checks) | build; svelte-check; all 44 pages load live; ColdLight cannot resolve an app import |
| C3 | Plan 0001 L3 (SvelteKit 3) finishes on top | plan 0001 L3's checks |

**Ruled 2026-10-18 (owner): option 1, a real internal package at `packages/coldlight/`.**
Where ColdLight lives was:

1. **Recommended: a real internal package at `packages/coldlight/`**, the
   standard `apps/*` + `packages/*` layout, `git mv` with history. Its own
   `package.json` already says this is the intent.
2. ColdLight stays a folder of the app; the empty package file is deleted
   and the boundary is held by the C0 test alone.

### C2 in three steps (inventory 2026-10-18)

What moves: 1,306 tracked files (1,090 code, 125 docs, 50 browser tests, no
stories). ColdLight's only outside packages are `svelte`, `arktype`, `clsx`,
`lucide-svelte`, `shiki` (plus `vitest` / `vitest-browser-svelte` in tests);
no `$app` or `$env` imports. The app imports it from 139 files: 466 imports,
60 specifiers, 336 of them `components/<name>/index.js`.

Tools that name `src/lib/design` today: Tailwind (auto-detection stops at the
app folder, so the package needs an `@source`), `app.css` and Storybook
`preview.ts` imports, the app's `biome.json` overrides and ignores, the
app's `vitest.config.ts` (its header says `@package @devpulse/coldlight`: it
is ColdLight's config), `tsconfig.json` excludes, lefthook (`tokens-regen`,
`coldlight-verify`, `coldlight-docs`, and the `src/**` globs of `biome-lint`,
`no-raw-values`, `no-legacy-prefixes`, `svelte-check`, `docs-preflight`),
the raw-values and coldlight-boundary hooks, five docs-preflight checks and
`cowlevel.policy.json`, the token pipeline and `scripts/coldlight/*`,
typedoc, release-please (config, manifest, `release.yml`), CODEOWNERS,
`.gitignore`, `config.json`, `project.manifest.yml`, and CI (`ci.yml`,
`verify-commits.yml`).

Found on the way: `interfaces/desktop/pnpm-lock.yaml` is stale (last touched
2026-02-02; the root lockfile is the live one since 2026-05-14) yet CI keys
its cache on it; `package.json` scripts `ds:generate`, `ds:validate`,
`coldlight:inventory`, `coldlight:generate` run files that do not exist; the
`./style-macro` export points at a folder that does not exist.

| # | Outcome | Check |
| --- | --- | --- |
| C2a | Workspace foundation, nothing moves: a root `biome.json` holds the shared rules (Biome 2 monorepo form) and the GritQL rules move to `scripts/biome/gritql/`; the app's `biome.json` becomes `"extends": "//"` plus its own overrides; `pnpm-workspace.yaml` gains `packages/*` and a `catalog:` for every dependency the app and ColdLight share, so both resolve one copy; the stale lockfile goes and CI caches on the root one | `biome check` reports exactly what it did before; `pnpm install --frozen-lockfile`; svelte-check; `vite build` |
| C2b | The move: `git mv` to `packages/coldlight/` as it stands (its `exports` already assume that root). `package.json` gets an `exports` map of the entry points that have consumers (`types` / `svelte` / `default` on source) and `"imports": {"#coldlight/*": "./*"}`, declares its own dependencies, and gains `check` and `test`; its own `tsconfig.json`, `biome.json` (`extends "//"` + ColdLight's overrides) and `vitest.config.ts` (the browser project, moved from the app). Codemod: ColdLight's `$lib/design/…` → `#coldlight/…`; the app's → `@devpulse/coldlight/…`, deep paths normalised to entry points (`utils/cn.js` and the layout utils → `utils`, `Text.svelte` → `components/text`, `svg-types.js` → `svg`, …; `svg/filters` and `debug` indexes gain their components), duplicates merged, imports re-sorted. The app depends on `workspace:*`; every tool path above follows; the boundary test also asserts the app reaches ColdLight only through `@devpulse/coldlight` | both svelte-checks 0 errors; Biome clean in both; arch tests; ColdLight's 50 browser test files; `vite build` with a ColdLight-only class present in the CSS; all 44 pages live, no console errors |
| C2c | ColdLight owns its build: the token pipeline, its DTCG sources, `scripts/coldlight/*`, `validate-specs.ts` and typedoc move into the package as its `tokens`, `verify` and `docs` scripts, with their dev dependencies; lefthook runs them there, and `tokens-regen` watches the DTCG sources (its glob names `tokens/tokens.ts`, which has never existed); the four package scripts whose files are gone are traced, not deleted — `generate-inventory.ts` and `generate-manifest.ts` (deleted 2026-03-20, `31dfab89`) restored from history and made to work, or shown covered by a current tool; `coldlight-generate.ts` and `coldlight-validate.ts` (never committed) put to the owner; the boundary test's app-side check gains `scripts/` (today the pipeline still reaches into the package by relative path) | `tokens` regenerates byte-identical output; `verify` and `docs` pass; the boundary test covers `scripts/` |

### Icon size tokens (owner 2026-10-19)

> "add an icon-size token please that is a shortcut and we are in
> pre-release and I want this correctly done"

ColdLight sized Lucide icons with literal px (`size={16}` ×8, `{14}` ×2,
`{20}` ×1) and had no icon-size token. Design, all on existing patterns:

- **Source:** semantic group `iconSize` in
  `tokens/src/semantic/icon/size.tokens.json`, hand-authored rem like
  `borderWidth`: `xs` 0.875rem (14 px, dense chrome), `sm` 1rem (16 px,
  beside body text, buttons, inputs), `md` 1.25rem (20 px, tiles, headers),
  `lg` 1.5rem (24 px, Lucide's native grid). Steps match what ColdLight
  already uses and the common design-system icon scales (Carbon 16/20/24/32).
- **Outputs:** `--icon-size-*` in `styles/semantic/icon.css`; Tailwind
  `@theme` key `--spacing-icon-*` (the layout namespace, so the boundary
  gate allows it), which gives `size-icon-*`; `types/icon.d.ts`.
- **Consumption:** icons take `class="size-icon-<step>"` (a layout
  utility; CSS overrides Lucide's `width`/`height` attributes); no literal
  icon px in ColdLight. The app's own literal icon sizes are a follow-up.

### ColdLight across frameworks (owner ruling 2026-10-19)

> "if its better to have a coldlight support react and sveltekit app"

- **Who would consume it:** the owner's other sites are React: `shippin`
  (React 18), `nomen-alpha` `apps/login` and `apps/docs` (Next 16, React 19),
  `vibeguard` and `onemanwho` (Next 16), `devlabs/connectome` (React 18).
  DevPulse is the only SvelteKit app.
- **Measured:** framework-free already — tokens and generated CSS,
  `renderForge`, `visual/`, `presets/`, `schema/`, `config/`, `types/`, all
  72 `*.anatomy.ts`. Svelte-bound — 221 components; behaviors (66 runes
  files, 110 importing Svelte types or context).
- **Options:** (a) core + Svelte bindings now, React bindings when a React
  site needs them, behaviors as ColdLight-owned state machines in Zag's
  shape; (b) Svelte-only, core kept framework-free, React decided later;
  (c) Web Components.

**Ruled 2026-10-19 (owner): (b).** No package split and no React work now.
The core stays free of Svelte (F0 enforces it), and the Provider's contract
is attributes, so a React binding stays possible.

| # | Outcome | Check |
| --- | --- | --- |
| F0 | Framework-free core, enforced: an architecture test fails when `styles/`, `theme/`, `generated/`, `types/`, `renderforge/`, `visual/`, `presets/`, `schema/`, `config/`, `utils/` or any `*.anatomy.ts` imports `svelte` or holds a `.svelte.ts`. Known today: `utils/cn.ts` (only the `ClassValue` type, which `clsx` itself exports); `styles/{index,base-state.svelte,macro-mappings}.ts`, imported by nothing — they are the Visual Page Builder's state and 11-axis mappings, and the VPB itself was deleted 2026-03-20 (`31dfab89`, "fixing foundation") although §5 still relies on it. Not deleted: moved out of `styles/` (which then holds only generated CSS) into `vpb/`, kept for the VPB's rebuild, on the owner's OK | the test passes, and fails on a seeded import |

### Provider — the documented API (owner 2026-10-19)

The owner ruled the documented per-concern API (`colorScheme`, `defaults`, …)
better than the `theme` object. Facts:

- The `theme` object (`provider/types.ts`, 2026-03-17) is mounted nowhere.
  The documented API (`ColdLightProvider.mdx`, 2026-03-19, "React Spectrum
  Provider, ported to Svelte 5") was never implemented.
- ColdLight is dark-only: its CSS has no colour-scheme selector, and
  `tokens/src/modes/light.tokens.json` (24 draft tokens) is outside the
  build's sources. Nothing reads `data-scale`.
- §4 above (owner-confirmed): concerns are scope attributes that the CSS
  cascade inherits, nearest scope wins; §6: `renderForge` emits attributes
  only. So the Provider writes attributes; it does not merge a JS object into
  each component.

| Prop | Writes | Effect |
| --- | --- | --- |
| `colorScheme` `dark` \| `light` (unset → the OS preference) | `data-color-scheme`, CSS `color-scheme` | once light mode exists (L1) |
| `density` (the docs' `scale`; `data-density` is the name decided 2026-10-10) | `data-density` | once the scope layer exists (Phase 2) |
| `locale` | `lang`, `dir` | at once: screen readers, right-to-left |
| `defaults` `{ surface, typography, accent }` | `data-surface`, `data-typography`, `data-accent` | once the scope layer exists (Phase 2) |
| `motion` `reduce` \| `full` (unset → the OS `prefers-reduced-motion`) | `data-motion` | with the motion tokens |
| `isDisabled`, `isQuiet`, `isEmphasized` | context, read by behaviors (`aria-disabled`) | per component as each adopts it |

A nested Provider writes only what it is given; everything else is inherited.
Every concern of the `theme` object is included before the object is
replaced: `accent` → `defaults.accent`, `colorScheme` → `colorScheme`,
`scale` → `density`, `neumorphism` (a surface choice) → `defaults.surface`,
`animations` (an in-app switch, not only the OS setting) → `motion`.
To confirm: the `density` values; whether and when light mode (L1) ships.

| # | Outcome | Check |
| --- | --- | --- |
| P0 | The Provider per the table, in Svelte; mounted at the app root; the `theme` object replaced only once each of its concerns works through the new props, with the owner's OK | component tests (attributes, nesting, each former `theme` concern); live: the root carries `lang`, `dir` and the attributes |
| L1 | Light mode: `modes/light.tokens.json` built as `[data-color-scheme="light"]`, with `prefers-color-scheme` as the default | token build; live toggle |

### Storybook — ColdLight's workshop (owner 2026-10-19)

> "rewrite storybook but make sure that is not the correct path or how a real
> senior dev would approach"

Facts:

- Storybook 10.3.0 runs inside the app on the SvelteKit framework. Its two
  stories crash at runtime: Svelte `invalid_default_snippet`, from Svelte 4
  `let:args` inside addon-svelte-csf 5's snippet `<Story>`. Their 12
  smoke-test passes are false positives.
- `Panel.stories` documents no ColdLight component (raw divs, legacy
  classes). `Configure.mdx` is Storybook's boilerplate.
  `ColdLightProvider.mdx` documents the unimplemented API (P0 implements it).
  `Terminology.mdx` describes the March model (8-axis encoding, three tiers).
- `@storybook/addon-actions` 9 and `addon-console` are installed and
  unregistered (actions are in Storybook's core since 9).
- Latest stable: Storybook 10.6.2, addon-svelte-csf 5.1.5.
- Specs: `Desktop.md` (a `ui/` component "could be shown in Storybook with
  fake data"); `PROGRAM-COLDLIGHT.md` (each component renders in the
  harness); `SPRINT-GOLD-STANDARD-BUTTON.md` §6 (props, accessibility,
  keyboard, usage); this plan's C2 row (Storybook moves with ColdLight).

Rewriting the two stories in place would be the shortcut. The path:

| # | Outcome | Check |
| --- | --- | --- |
| S0 | Storybook lives in `packages/coldlight`: `@storybook/svelte-vite` 10.6.2, addon-svelte-csf 5.1.5, docs, a11y (`test: "error"`), the Vitest addon as a project in ColdLight's Vitest config, a toolbar driving the Provider decorator (P0), Tailwind through `@tailwindcss/vite` for ColdLight's layout utilities. The app's Storybook config, its Storybook dependencies and its `storybook` Vitest project move with it (nothing left behind in the app). `Configure.mdx` becomes ColdLight's welcome page; `Panel.stories`' purpose (glass surfaces, glow variants, bevel progression, depth scale) becomes Foundations/Surfaces stories over the real presets; `ColdLightProvider.mdx` rewritten to P0's API; `Terminology.mdx` rewritten against this plan's model. Nothing is deleted | `storybook build`; the stories-as-tests run with zero unhandled errors |
| S1 | Button, the gold standard, in Svelte CSF 5 (`defineMeta`, args, snippets): every preset, size and state; a docs page with props, accessibility, keyboard and usage; interactions as play functions | stories pass as browser tests; a11y clean |
| S2… | One component family per phase, stories next to their components; that family's share of the 106 failing tests triaged (the test or the component fixed) | the family's suite green |

Order: F0 → P0 → S0 → S1 → S2…; L1 and Phase 2 when the owner orders them
(they give the Provider's visual props their effect).

### Workshop generated from the sources (owner 2026-12-01)

> "We should be building coldlight truly in parallel and then we have the
> variants for this site colocated. We want strict patterns that make it easy
> over time to develop and grow and scale this and generate organized UI that
> has tabs and groups it all naturally for configurations at build so we do
> not have to author routes manually."

Why: the A2b check could not be done. Toggle and Menu render nowhere, Tree
only in one hand-written story, and `/ui-demo` shows Buttons only. M10 needs
every look visible in dev. A hand-written gallery would fall behind the files
the way the stories did.

**The pattern.** Nobody writes a page, route or story to make a look visible.
The workshop is generated from the files that already define the look:

| Source (already exists) | Gives the workshop |
| --- | --- |
| `primitives/<kind>/<kind>.spec.ts` (46): `label`, `description`, `category`, slots with element, role and ARIA | the sidebar group (`category`), the docs page's anatomy and accessibility tables |
| `components/<kind>/<kind>.tokens.json` (20): the variant, size, tone, state and part sections and their defaults | the matrices: every variant × size, every tone, every state, every part |
| `<kind>.types.ts` | the Controls panel |
| `semantic/` and `primitives/` token files, the 6 family scopes | Foundations: one page per axis showing every token, including the never-emitted ones flagged as such (M10), and one page per family |
| `domains/<domain>/ui/<name>/<name>.tokens.json` (the app's feature looks) | the app's workshop, grouped by domain |

**The mechanism** (verified in the Storybook 10.6.5 docs, "Indexers"):

1. An `experimental_indexers` entry reads each kind file and its spec, then
   returns the index entries. The sidebar becomes `Components/<Category>/<Kind>/{Variants, Sizes, States, Parts}`
   plus a Docs tab, and `Foundations/<Axis>` and `Families/<Family>`.
2. A Vite plugin turns that import into CSF at load time, so no story file
   exists on disk.
3. Storybook supplies the tabs (Docs, Canvas) and the panels (Controls,
   Accessibility, Interactions). A global toolbar sets the family
   (`data-surface`), color scheme, direction (ltr/rtl), forced colors and
   reduced motion, so every page shows every combination.

Hand-written `<Kind>.stories.svelte` files beside a component still exist. They
hold the interaction tests (play functions) and real-content examples, and
they merge under the same title.

**In parallel, with the site's looks colocated.** ColdLight's workshop lives
in `packages/coldlight` and imports nothing from the app (S0). The app keeps a
workshop of its own for its features. It indexes the feature token files the
same way and composes ColdLight's workshop through Storybook `refs`, so one
sidebar shows both and neither copies the other.

This changes S0's "nothing left behind in the app": the app keeps a feature
workshop, and only ColdLight's own stories and config move.

A kind with a spec but no kind file yet (83 of the 103 components) still gets
a page. It shows the docs from its spec and a "no kind file yet" status. It is
listed, never hidden.

| # | Outcome | Files | Check |
| --- | --- | --- | --- |
| W0 | *Done 2026-12-01.* S0 as written, except that the app keeps its Storybook for features. ColdLight's runs from `packages/coldlight` | `.storybook/{main,preview}.ts` in the package, package scripts and deps, the app's `main.ts` | `storybook build` in both; the existing stories load |
| W1 | The kind indexer and Vite plugin. Every kind file appears as Variants / Sizes / States / Parts under its spec's category, with a Docs tab from the spec. **The A2b check happens here** | `.storybook/indexers/kind.ts`, `.storybook/vite-kind-stories.ts`, `main.ts` | the sidebar lists all 20 kind files and 46 specs; Switch, Toggle, Tree and Menu are visible; a11y panel clean |
| W2 | The global toolbar: family, scheme, direction, forced colors, reduced motion | `preview.ts`, one decorator | each control changes the page live |
| W3 | Foundations and Families pages from the token files; tokens no output emits are flagged (M10) | `indexers/foundations.ts`, the plugin | one page per axis and family; the 132 never-emitted tokens show, flagged |
| W4 | The app's feature workshop: feature token files by domain, with ColdLight's workshop composed through `refs` | the app's `.storybook/main.ts`, its indexer | AgentHub and chat feature looks are visible beside ColdLight's |

Order: W0 → W1 (owner checks A2b in it) → W2 → A3 (Button, checked in the
workshop with `destructive` beside `danger`) → W3 → W4. S1 and S2 then cover
only the hand-written interaction stories, not the visual matrices.

**Recipes, modes and physics (M11–M13), proposed phases.** Each waits for
the owner's go. With them, W2's toolbar gains a recipe picker per axis and a
scheme switch, so every mix can be seen before it ships.

| # | Outcome | Check |
| --- | --- | --- |
| T0a | *Done 2026-12-02 (owner: "do mv").* One source for the build (C2c, K10). `git mv` moved `interfaces/desktop/src/lib/design/tokens/src` (182 files) to `packages/coldlight/tokens/`, and the 24 provenance rows follow it. The build reads token sources and kind files only from the package: `sd.config.mjs` (`paths.source`, `paths.componentSource`) and the six scripts that named the old folder. The quality gate's token-file match is fixed (it never matched on Windows). Found: the package's Biome run, which no hook or CI job calls, reports 21 format findings in the moved JSON beside its existing 161 errors; T1 rewrites those files. Files: 7 build scripts, `checklist.ts`, `SOURCES.tsv`; the move (one batch) | `ds:tokens:check`: 234 outputs, 0 changed after the move; then only the two generated headers that name the folder; 36 token tests; `restore_history.py --check` |
| T0b | The app takes its CSS from the package: `app.css` imports `@devpulse/coldlight/index.css` instead of the restored `lib/design/index.css`, and `build.mjs` stops mirroring `styles/`, `theme/`, `types/` and SVG presets into the restored copy (which is what keeps changing restored files, K10). The package's entry adds one import the app lacks, `generated/border-default.css` (Tailwind 4's default border colour), so borders may change on screen. Files: `app.css`, `build.mjs` | `ds:tokens:check`; `pnpm check`; owner on screen |
| T0c | The third copy, `interfaces/desktop/scripts/build/styledictionary/tokens/src/` (presets and the light mode, read by nothing), and the two older configs (K12) are traced: each file is shown covered by `packages/coldlight/tokens/` or included there (M10); nothing deleted without the owner's OK | the coverage list |
| T1a | The gate, in report mode: the schema for the 11 axis files and the structure files (M14), and a coverage report on K11's 1,712 unread tokens, each one either the same value as a read token or unique. It brings back the four lost March checks (plan 0009 step 3, 2026-12-03) in the live build: every listed token is emitted as a CSS property (`token-contract`; `borderRise` is listed and read but never emitted, and `GlassButton`/`GlassCard` use it); every `var(--x)` in a token value names an emitted property (`registry-refs`; e.g. `sheet.tokens.json:79`); every component folder has its kind file and its declared defaults exist (`kind-coverage`; 20 of 100 folders have one, the rest are skipped silently); and the file-path schema test (`scripts/dev/file-schema.test.ts`). Files: `build.mjs`, `kind-css.mjs`, `sd.config.mjs`, the restored test | the report lists every finding; no output changes |
| T1b… | One or two axes a phase. The axis file is created. Its tokens move in from the topic files and the six families (as recipes, M11), and K11's unique tokens are included (M10). The gate turns strict for that axis | `ds:tokens:check`: CSS identical per axis |
| T1z | The docs match the files (K13). The gate is strict for every axis. `data-surface` still sets everything | no rule source describes files that do not exist |
| L1 | Sections (M14): the canonical list with both labels, the sections source, its Tailwind utilities, the TypeScript union and the drop targets. The shell's `layout.*` dimensions are registered | the shell renders the same; the VPB lists the drop targets |
| T2 | Per-axis selection: `data-<axis>` attributes, the generated per-recipe CSS, themes as data, a look prop on components; kind files name roles | `pnpm check`; the workshop mixes recipes live |
| T3 | Modes and eye care: `light-dark()` from the axis files, a per-entity `color-scheme`, the WCAG AA gate and APCA report, glass solid under reduced transparency, the generated resolver document | validator; both modes in the workshop |
| T4 | The `vector` recipe (flat vector 2.0), from the owner's references | owner on screen |
| T5 | Physics: spring tokens to `linear()`, keyframes on the `animation` axis, the pointer behavior with `Spring` | reduced motion stops it; owner on screen |

Order, owner 2026-12-01 ("11 files first"): T0a → T0b → T0c → T1a → T1b… → T1z → L1 →
W1 → W2 → T2 → T3 → A3 → T4 → T5 → W3 → W4. T0 comes first because T1 has
nowhere single to write until the package owns its sources. Each phase after
T0a waits for the owner's go.

### Tests and behaviour contracts (owner 2026-10-22: "fix the errors and not take shortcuts")

**Measured 2026-10-22.**

- ColdLight: 379 tests, 106 failing in 31 files.
- 42 `primitives/*/*.spec.ts` (the primitives' `definePrimitive` specs) were collected as suites; fixed `d3c82a3c` (runner includes `*.test.ts`, no pinned port).
- svelte-check warnings 4 → 0 (`d3c82a3c`, `1b109bce`).
- App: 17/17 pass; Storybook's two stories error (S0/S1 rebuild them, not patched in place).

**Triage.** Every failing test was read against, in order: the primitive spec, then the anatomy and hook, then the APG pattern, then the props, then §0s. No test is skipped or deleted. Each is either:

- fixed in the component, when the test encodes the spec; or
- rewritten to the current contract, when it asserts something the spec or model rules out.

Causes found:

| # | Cause | Where |
| --- | --- | --- |
| C1 | Hooks drifted from spec and anatomy (roles, ARIA) | Table `grid` (spec: native `<table>`); Steps `group` (anatomy: `<nav>`); Badge `presentation` (spec: no role); Form `aria-disabled`; Heading `aria-level`; Progress null → 0 (indeterminate lost); Sheet close label, unrendered labelledby; InputGroup no `data-disabled` |
| C2 | Components ignore or stub their hook | Toolbar never calls `useToolbar`; ToggleGroup, ScrollArea, FormField hooks are stubs (the March builder deletions `c172b6b4`, `ddf975f0`); Stat has no behaviour; InlineMessage's hook ignores `tone` |
| C3 | One attribute per state (§4); tests used a catch-all `data-state` | Checkbox, Switch, Textarea, Form (`data-disabled`, `data-invalid`, `data-readonly`, `data-submitting`) |
| C4 | Dead props | `size` on Sidebar, Steps, Table, Toolbar, InputGroup, Prose, ScrollArea, DescriptionList, Form, FormField, ToggleGroup; DescriptionList `variant`; Steps `linear`, `onActiveStepChange`; Sidebar `onExpandedChange`; Progress `indeterminate`. Each emits its selection attribute (`data-size`); layout-only sizes keep a layout map |
| C5 | Tests assert visual Tailwind classes or old names | Kbd, InputGroup, List, Prose, InlineMessage, Spinner, Sheet `border-l`, Callout `data-state`, chat `-bg`. They assert the selection attributes or layout classes |
| C6 | Harness | `expect(locator).toBeTruthy()` always passes; required snippets missing (ChatFrame `children`, Sheet `trigger`); role locators for roles the spec does not give |
| C7 | Controlled props copied into `$state` once (≈25 hooks) | toggle, switch, checkbox, button, radio-group, select, tabs, combobox, sliders, fields, menu, dialog, alert-dialog, popover, sheet …; only Disclosure does controlled + uncontrolled right |
| C8 | `{...rest}` after the component's own attributes (callers replace `data-kind`, `data-slot`, `role`) | Banner, Callout, ChatFooter, ChatFrame, DescriptionList, EmptyState, Form, FormField, Badge, Checkbox |
| C9 | Props dropped | Progress and Textarea spread no `rest`; Spinner's labelled branch; ChatFooter/ChatFrame drop `style`; InputGroup leaks `invalid` to the DOM |
| C10 | Wiring broken | FormField's label points at an id nothing has, `aria-describedby` always set; Sheet's overlay `popover` never shown (no backdrop), no focus trap; Progress labelled by an unrendered id; Toolbar unreachable by Tab; `aria-expanded` on Sidebar's navigation; `aria-busy` on aria-hidden Skeleton; Switch/Checkbox lack native `disabled`; SkipLink lost its focus target |
| C11 | Hooks called inside `$derived(useX({…}))`: rebuilt on every prop change, so ids regenerate and own state resets | ≈20 components (Button fixed `e69dd0f4`; Alert, Badge, Banner, DataTable, DescriptionList, Form, FormField, Heading, InlineMessage, InputGroup, Label, LinkPreview, List, LoadingOverlay, NotificationCenter, ScrollArea, Separator, Sidebar, Skeleton …). Hooks are called once with getters |
| C12 | `{...rest}` after the hook's attributes replaces its handlers: a caller's `onclick` disabled a toggle; Enter toggled a toggle button twice (`useButton`'s keydown toggled and clicked) | Button fixed (`mergeProps` in `utils/`, React Aria's merge: handlers chain); Toggle, Switch, Checkbox and the other spreading components adopt it |

**Phases.** Each phase touches ≤ 5 hand-written files plus their tests. It is done when the family's suite is green, svelte-check reports 0/0 and the live check holds; one commit per phase.

- **T1 shared test conventions.** A `_testing` helper locates a kind's part by `[data-kind][data-slot]`. Existence is asserted with `expect.element(…).toBeInTheDocument()`. Required snippets come from `createRawSnippet`.
- **T2 controlled state (C7).** One primitive in `behaviors/_internal`, then adopted by the hooks, ≤ 5 per phase.
- **T3… one family per phase:**
  - status: badge, banner, callout, inline-message, spinner, skeleton, loading-overlay, progress;
  - inputs: checkbox, switch, textarea, input-group, form, form-field;
  - navigation and structure: steps, sidebar, toolbar, toggle-group, skip-link, scroll-area;
  - content and data: heading, kbd, prose, stat, empty-state, list, description-list, table;
  - ColdLight's generic chat components: chat-frame, chat-footer;
  - overlays: sheet.

  Each family fixes C1–C6 and C8–C10 for its kinds; each kind's tokens file follows when its 0s.6 batch comes.

**Decided by rule (logged):**

- The field error is polite (primitive spec and `useField`) over the anatomy's "assertive"; the anatomy text is corrected.
- Prose typography comes from a `prose.tokens.json` with child-element rules (Tailwind = layout only), not the typography plugin.

**Owner, 2026-10-22:**

- Controlled state is `value` / `defaultValue` / `on…Change` (React Aria's model, as `useDisclosure` does).
- ToggleGroup's root is `group`, with `data-orientation` and no `aria-orientation`; the anatomy is corrected.
- Callout gains icon and content parts, with `role="note"` on the root.
- Headings keep their native level: `aria-level`, with `role="heading"`, only when rendered as another element. The spec's enforcement becomes conditional.


### The log kind (owner 2026-10-23: "ColdLight log kind first")

ColdLight has no log component, so about ten places hand-roll a monospace log view:
- `DevtoolLogsTab`: the devtools README's own reference, built from divs, inline colours and Tailwind `font-mono`;
- `ScopedLogPanel`;
- the TTS, Candle, llama.cpp and DuckDB devtools;
- the runtimes page;
- the DevForge dashboard;
- the Action log (plan 0008 R20b);
- ColdLight's ChatDashboard.

The owner chose a kind first. The Action log adopts it, and the others move to it as each is touched.

What it has to be:
- **A live region in reading order.** `role="log"`: new entries only at the end, polite announcements, `aria-atomic` false, and an accessible name required ([MDN, log role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/log_role)).
- **Keyboard-scrollable.** A scrolling region must be reachable by keyboard (WCAG 2.1.1; axe `scrollable-region-focusable`), so the root is `tabindex="0"`.
- **Following the end.** At the bottom, new lines keep it at the bottom. Once you scroll up it stays put, and it resumes when you return to the bottom. `data-following` says which.
- **Lines with parts.** Time, level, source, text (the parts `DevtoolLogsTab` draws). A level is a tone on its part: error → `error`, warn → `warning`, info → `info`, debug and trace → `muted`, names ColdLight already uses (status tones; Spinner's `muted`).

What the generator lacks: a kind file gives variants, sizes, tones and states to one part, and other parts only fixed values (`kind-css.mjs`, the `part` section). A log needs both a variant on its panel (the family surface) and a tone per line level. The fix is general, since table cells and list items with a status need it too: **parts take tones**. `part.<slot>.tone.<name>.<property>` becomes `[data-kind][data-slot="<slot>"][data-tone="<name>"]`, with a generated `<KIND>_<SLOT>_TONES` union.

| # | Outcome | Files | Verification |
| --- | --- | --- | --- |
| LG1 | Parts take tones in kind files, as above. A tone a part does not declare is refused, as unknown sections and states are today | `interfaces/desktop/scripts/build/styledictionary/kind-css.mjs`, `kind-css.test.mjs` | `node --test` on the generator: a part tone emits its selector and union; existing kinds' CSS byte-identical (token build diff empty) |
| LG2 | The behaviour: `log.anatomy.ts` and `useLog`. The anatomy has root (`div`, `role="log"`, named, `tabindex="0"`, `data-following`), list (`ol`), line (`li`, repeatable) and time / level / source / text. `useLog` is called once with getters (C11) and follows the end, attached to the root | `behaviors/display/log/{log.anatomy.ts, log.types.ts, use-log.svelte.ts, index.ts}`, display + master barrels | Vitest: the ARIA contract (role, name, tabindex), following, stopping when scrolled up, resuming at the end |
| LG3 | The component: `Log` with `log.tokens.json`. The panel's variants are family roles, defaulting to the popover's `elevated` look for a raised panel. Mono text is from tokens (`--font-mono`), not Tailwind. Lines have a hairline separator; levels are part tones. Props: `lines` (time, level, source, text), `label`, `variant`, `surface`, `following`, an `empty` snippet. Lines are keyed by id, else position (logs only append) | `components/log/{Log.svelte, log.tokens.json, types.ts, index.ts, Log.test.ts}` (+ generated `log.generated.ts`, `styles/components/kinds/log.css`) | Vitest: anatomy, ARIA, tones per level, empty state, caller attributes (C9/C12); `pnpm check` both packages; token build adds only `log.css` |
| LG4 | The Action log adopts it (plan 0008 R20b) | see plan 0008 | live |

Later, not in these phases:
- **Virtualizing long logs.** ColdLight has `behaviors/interaction/virtualizer`. The line cap is a policy value, so it belongs in schema'd config with a floor (owner 2026-10-21).
- **Each hand-rolled view moves to `Log`** when it is next touched.

## Phases (approval between each)

*2026-10-22: Phases 1 (type roles, per-kind defaults), 3 (states as attribute
deltas) and 5 (attributes-only renderer) are carried out inside 0s, per kind;
Phase 2's scope layer starts in 0s.5 (`data-surface`) and Phase 4's feature
overrides in 0s.7 (chat). The table stays as the outcome each must reach.*

| # | Outcome | Files (≤5 unless generated) | Verification |
| --- | --- | --- | --- |
| 1 | Typography presets + per-kind defaults for `text` / `heading` (fixes raised-card text). Kind contract gains `concerns` + per-concern defaults; each component's definition is colocated with it (`components/<kind>/definition.ts`). | `presets/typography.tokens.json`, `components/_base/types.ts`, `visual/intent-map.ts`, `components/text/*`, `components/heading/*` | Live: every `[data-kind=text],[data-kind=heading]` computes transparent background, no shadow, no border |
| 2 | Scope layer: attribute → semantic property CSS, layer order, `@scope` | generator format + `index.css` layer order | Live: change `data-accent` on a container; only its subtree changes |
| 3 | Surface presets split out; states as attribute deltas; `-hover/-active/-disabled` copies removed | `presets/surface.tokens.json`, generator, `render.ts` | Live per state; gate counts drop |
| 4 | Feature overrides: collector + first override (setup wizard) | collector, `setup-wizard.tokens.json`, `build.mjs` | Override changes only `[data-feature=setup-wizard]` |
| 5 | Remove inline chains from `render.ts`; migrate remaining consumers | `render.ts` + consumers in batches | Zero inline `--style-*` / `--preset-*` in live DOM |

Every phase: `pnpm ds:tokens:build`, `svelte-check` 0 errors, biome clean,
`coldlight-boundary` gate counts ≤ baseline, Playwright/CDP screenshots and
computed-style assertions on the running app.

## Decisions

1. **Type roles — decided 2026-10-10:** Material 3 roles, display / headline /
   title / body / label × large / medium / small.
2. **Scope attributes — decided 2026-10-10:** `data-surface`,
   `data-typography`, `data-accent`, `data-density`.

### Type role mapping — extends what exists

Rule: every value comes from an existing token — an existing `textStyle.*`
unchanged, a step on ColdLight's own fluid `font-size` primitive scale, or an
existing size combined with its group's existing weight / line height /
tracking. Nothing is imported. All 10 existing styles keep their exact values.
Sizes descend monotonically through the table.

| Role | Built from (all existing) | Size | Weight | Line height | Tracking | Family |
| --- | --- | --- | --- | --- | --- | --- |
| display-large | `font-size.4xl` + `display-lg` conventions | 4.7348rem (fluid) | 700 | 1.1 | 0.02em | display |
| display-medium | `font-size.3xl` + `display-lg` conventions | 3.552rem (fluid) | 700 | 1.1 | 0.02em | display |
| display-small | `font-size.2xl` + `display-lg` conventions | 2.6647rem (fluid) | 700 | 1.1 | 0.02em | display |
| headline-large | `display-lg` unchanged | 2rem | 700 | 1.1 | 0.02em | display |
| headline-medium | `display-sm` unchanged | 1.5rem | 600 | 1.2 | 0.01em | display |
| headline-small | `heading-lg` unchanged | 1.25rem | 600 | 1.3 | -0.01em | sans |
| title-large | `heading-sm` unchanged | 1rem | 600 | 1.4 | -0.005em | sans |
| title-medium | `body` size + `heading-sm` conventions | 0.875rem | 600 | 1.4 | -0.005em | sans |
| title-small | `body-sm` size + `heading-sm` conventions | 0.8125rem | 600 | 1.4 | -0.005em | sans |
| body-large | `heading-sm` size + `body` conventions | 1rem | 400 | 1.5 | 0 | sans |
| body-medium | `body` unchanged | 0.875rem | 400 | 1.5 | 0 | sans |
| body-small | `body-sm` unchanged | 0.8125rem | 400 | 1.45 | 0 | sans |
| label-large | `body` size + `caption` conventions | 0.875rem | 500 | 1.4 | 0.01em | sans |
| label-medium | `caption` unchanged | 0.75rem | 500 | 1.4 | 0.01em | sans |
| label-small | `overline` unchanged | 0.6875rem | 600 | 1.3 | 0.08em | sans |
| `code` *(ColdLight extension)* | `code` unchanged | 0.8125rem | 400 | 1.6 | 0 | mono |
| `stat` *(ColdLight extension)* | `stat` unchanged | 1.5rem | 700 | 1.1 | 0.02em | display |

### Phase 1 split

- **1a — tokens + generator:** the roles above as DTCG `typography` tokens
  aliasing font primitives; fix the generator flattening DTCG dimensions into
  separate `-unit` / `-value` variables (`theme/text-style.css`); generate
  `[data-typography="<role>"]` rules.
- **1b — components:** kind contract gains accepted concerns; `Text` defaults
  to `data-typography="body-medium"`; `Heading`'s level/size → role mapping
  is derived from what it renders today (measured live), so no heading
  changes size; text kinds stop resolving surface presets.

## Verification

Recorded per phase in the log below.

## Log

- 2026-10-10 — Draft. Items 3 (per-kind defaults) and 4 (scope inheritance)
  confirmed by owner, conditional on established-practice grounding (above).
- 2026-10-10 — Decided: Material 3 type roles; scope attributes `data-surface`,
  `data-typography`, `data-accent`, `data-density`. Type role value mapping
  proposed; Phase 1 split into 1a (tokens + generator) and 1b (components).
- 2026-10-10 — Corrected per owner: new roles extend existing ColdLight tokens
  only (no imported Material 3 values); `stat` kept as an extension; Heading
  role mapping measured from current rendering.
- 2026-10-13 — Phase 0 added (the token foundation) after an audit of the
  build. Sources: DTCG 2025.10 Format and Color modules; Material 3 tokens
  (AndroidX `StateTokens.kt` v0_210, `MotionTokens.kt`); Style Dictionary
  5.3.1 source.
  - Style Dictionary's `color/css` parses with tinycolor2, so an OKLCH
    *string* passes through untouched (faithful), while a DTCG color *object*
    is converted to sRGB hex or rgb, with chroma reduced first.
  - The wheel itself is the problem: constant chroma per hue and a
    grey-collapsing hex fallback.
  - Awaiting the owner's go on 0a (the chroma curve decision).
- 2026-10-18 — Package boundary section added (owner question while plan
  0001 L3 moved to SvelteKit 3): the empty `@devpulse/coldlight` package file
  breaks `#lib`; 16 ColdLight files import the app. Research and path C0–C3
  recorded; ruling needed on where ColdLight lives.
- 2026-10-18 — Owner ruling: ColdLight becomes a real internal package at
  `packages/coldlight/`. C0 done: `tests/architecture/coldlight-boundary.test.ts`
  holds the 22 imports in 16 files as the known list; it fails on a new one
  (verified with a seeded import) and on a fixed one still listed.
- 2026-10-18 — C1a done: the knowledge family. The 8 entry-type cards moved
  to `domains/app/knowledge/ui/knowledge-cards/` (props in, types from the
  domain's `util`); `KnowledgeDeck`, `KnowledgeTerm`, `KnowledgeTermStrip`
  to the domain's `feature/`, exported through its `index.ts`.
  `ClyffyKnowledgeNudge` deleted (mounted nowhere; plan 0004 B4b). ColdLight
  keeps the generic `KnowledgeCard`, `KnowledgeMultipleChoiceCard`,
  `KnowledgeOrderingCard`. `ChatThread` / `ChatPanel` take an `empty` snippet
  instead of rendering `KnowledgeDeck`. Known list 22 → 6. Live: Latest,
  Slots devtool and a datastore devtool render the deck and term chips, no
  console errors.
- 2026-10-18 — C1b done: `CommunityFeedList` → `domains/app/community/ui/`,
  `LatestUpdateCard` → `domains/app/updates/feature/`, both exported through
  their domain's `index.ts`; ColdLight's `blocks/community` and
  `blocks/latest` are gone. Known list 6 → 4. Live: Latest and Community
  render, no console errors.
- 2026-10-18 — C1c done: `LoadingBlock` takes a `content` snippet instead of
  dynamically importing Clyffy's card; the Clyffy domain's new
  `ClyffyLoadingBlock` fills it, and the 6 devtools that showed the tip card
  use it. `ChatSidebar` takes its modes as data (`{ id, label }[]`) instead of
  the app's `ChatMode` and hardcoded English labels; its 6 browser tests pass.
  Known list 4 → 2. Live: the 6 devtools load, no console errors (the
  loading state itself was not triggered: it needs a model load).
- 2026-10-18 — C1d done, C1 complete: `TokenDebugOverlay` was two tools.
  The CSS token diagnostic is ColdLight's and stays in `design/debug/`; its
  raw inline values are deliberate (a token debugger must render when tokens
  are broken), so `design/debug/` joins the raw-values hook's allow-list
  beside `sys/debug/vpb/`. The HuggingFace-token panel (IPC + logger) was a
  duplicate of the models domain's `DownloaderTokenStrip` and is removed.
  The boundary test has no exceptions left: ColdLight imports nothing from
  the app.
- 2026-10-18 — C2 inventoried and split into C2a (workspace foundation),
  C2b (the move) and C2c (ColdLight owns its build); see "C2 in three steps".
- 2026-10-18 — C2a done: root `biome.json` holds the shared rules and the
  GritQL plugins (now `scripts/biome/gritql/`); the app's config is
  `"extends": "//"` plus its overrides (three overrides for files that no
  longer exist dropped); Biome is a root dev dependency. `biome check` on the
  app: 1,618 files clean, the 1,629 before less the 11 moved `.grit` files;
  seeded raw hex / raw px / `any` / `console.log` files still fail where they
  did. `pnpm-workspace.yaml` gains `packages/*` and a catalog of the 14
  dependencies ColdLight will share; the lockfile changed only in specifiers.
  The stale `interfaces/desktop/pnpm-lock.yaml` is deleted and CI caches on
  the root lockfile. svelte-check 0 errors, arch tests 17 pass, build passes.
- 2026-10-19 — C2b done: ColdLight is `packages/coldlight/` (`git mv`, 1,305
  renames), the workspace package `@devpulse/coldlight`. Its `exports` name
  the 10 entry points the app uses; inside, `#coldlight/*` (619 rewrites in
  370 files). The app's 465 imports in 138 files go through the package; the
  25 deep paths map to entry points (`svg/filters` and `debug` gained their
  components). Its own `tsconfig`, `biome.json` (`extends "//"`), Vitest
  config and `.gitignore`; `clsx` and `shiki` move to it; Svelte, Vite and
  Vitest resolve to one copy (catalog, plus `@types/node`, which moved
  25.2.3 → 25.5.2 within range). Tool paths follow: Tailwind `@source`,
  lefthook (ColdLight's own svelte-check and Biome commands), the raw-values,
  legacy-prefix and boundary hooks, docs-preflight (rules take their own
  `targetPath`), release-please, CODEOWNERS, CI, docs. Checks: ColdLight's
  svelte-check 0 errors standalone (it maps no app alias); the app's 0;
  Biome 551 + 1,071 files = the 1,618 before + 4 new; arch tests 18 (the
  boundary test also asserts the app reaches ColdLight only through the
  package); the token build is byte-identical; the build's CSS equals the
  pre-move build's except Svelte's path-derived scope hashes; the boundary
  gate counts and the docs-preflight result are unchanged; live, 44 pages
  load with ColdLight rendered and no exceptions (`/logs` uses no ColdLight
  component; `/latest` logs the updater's 404 for `latest.json`, which no
  release publishes yet).
  - **Found, not fixed:** 106 of ColdLight's 379 browser tests fail, the
    same 106 at the pre-move commit (assertions such as Badge's
    `role="status"` against the `presentation` it renders). Tests and
    components drifted; that is its own phase.
  - Hooks: the content-diff hooks read past git's 1,000-rename limit, so a
    large move is a set of renames, not every moved line added; the hex
    rule no longer matches HTML character references (`&#8249;`).
  - ColdLight's API docs now build against its own `tsconfig`. TypeDoc
    reads the `tsdoc.json` beside it, so ColdLight's dormant `tsdoc.json`
    became live: it extended `@microsoft/api-extractor` (installed nowhere)
    and its 15 tags are a subset of `typedoc.json`'s 61, the stated SSOT.
    Deleted. The docs script runs the workspace's TypeDoc instead of `npx`,
    which from the package folder would fetch another version.
  - The two legacy stories the move touched had raw canvas values; they
    now use `--color-void-base` and rem. They still use Svelte 4 `let:`
    syntax and a removed `ButtonIntent` type.
  - Owner ruling 2026-10-19: **Minion is public vocabulary.** Removed from
    `kernel_terms.toml` and the GritQL kernel-terms rule, matching
    `signals.registry.yaml` and `ip-protection.md`; the generated
    terminology loses its unused `helper` entry.
  - **Corrected 2026-10-19 (owner: deleting `tsdoc.json` was a shortcut).**
    `tsdoc.json` is restored and is now ColdLight's single tag source:
    `@microsoft/api-extractor` 7.59.4 (latest) and TypeDoc are ColdLight dev
    dependencies, it extends api-extractor's base and `typedoc/tsdoc.json`
    (TypeDoc's documented setup), defines ColdLight's 19 tags (adding the
    five its `.ts` comments used undefined: `@file` ×450, `@description`,
    `@consumers`, `@render`, `@theme`) and marks every tag supported, since
    api-extractor's base puts TypeDoc in allow-list mode. `typedoc.json`'s
    duplicate `blockTags` / `modifierTags` are gone. Effective tags: all 55
    block tags kept except `@generated-files` (not a valid TSDoc name,
    unused) and `@inheritDoc` (TSDoc's inline form, now inline); modifier
    tags 6 → 40 (TypeDoc's own, e.g. `@hidden`, were unrecognised before).
    Docs build with no warnings.
  - **Corrected 2026-10-19 (owner: OKLCH and px rules, no relaxing):** the
    raw-values hook's hex rule is back as it was. The `&#8249;` / `&#8250;`
    it flagged in `RangeCalendarHeader` are replaced by the Lucide chevrons
    `CalendarHeader` uses, sized by the new icon-size token (section above);
    ColdLight's 11 literal icon sizes now use `size-icon-*`. Live: `/devpulse`
    7 icons at 16 px, `/devtools` 5 at 20 px, `/chat`, `/clyffy`,
    `/devforge`, `/overmind`, `/wiredfront` at 16 px, each overriding
    Lucide's 24 px attribute. The `xs` title-bar icons and the range calendar
    render on no page, so they rest on the build (the `size-icon-xs` utility
    is generated) and svelte-check. The app still has 239 literal icon sizes
    in 58 files across 13 values (12 px ×86): moving them onto the token
    needs the scale extended first (at least a `2xs` step).
  - 2026-10-19 — Owner rulings: ColdLight stays Svelte-only with a
    framework-free core, React decided later; the Provider follows its
    documented per-concern API; Storybook is rebuilt as ColdLight's
    workshop, not patched. Sections above; phases F0, P0, L1, S0–S2 await
    approval.
  - 2026-10-19 — **Owner rule: dead code stays, or its purpose is included
    first; never deleted for being unused.** Audit of this plan's work:
    - Broke the rule, now restored: `ClyffyKnowledgeNudge` (deleted in C1a
      as unmounted) → the knowledge domain's `feature/knowledge-nudge/`,
      body unchanged, still unmounted until plan 0004 B4b (`b10dd488`);
      the token debugger's HuggingFace panel (removed in C1d as a
      "duplicate" without proof — the downloader strip has no reveal, no
      refresh, and lives only in the downloader) → `sys/debug/HfTokenPanel`,
      passed into the debugger as children, live under Ctrl+Shift+D
      (`bbd045d6`); ColdLight's `./behaviors`, `./config`, `./utils/*`
      exports, dropped in C2b for lacking importers (`b10dd488`).
      `tsdoc.json` was already restored (`eb9959e2`).
    - Checked and covered: `ChatSidebar`'s labels live in the app's
      `ChatModeSelector`; the `blocks/community` and `blocks/latest`
      barrels' components moved into their domains; `./style-macro` is the
      exported `./renderforge` (renamed 2026-04-01).
    - Put to the owner, not code: the stale `interfaces/desktop/pnpm-lock.yaml`
      deleted in C2a (the root lockfile covers the workspace); Biome and
      raw-values entries removed in C2a/C2b for paths that do not exist.
    - Plan rows rewritten so nothing is deleted for being unused: F0 (the
      VPB's state moves to `vpb/`), P0 (each `theme` concern included,
      `motion` added), S0 (`Configure.mdx` and `Panel.stories` rebuilt),
      C2c (missing scripts traced and restored).
    - Found: the VPB itself was deleted 2026-03-20 (`31dfab89`), while §5
      and the non-goals still rely on it.
  - Follow-up: the C2b commit skipped `coldlight-verify` and
    `coldlight-docs` (lefthook drops staged files outside a command's
    `root`, and theirs was the app). Both were run by hand before the
    commit and passed; they now run from the repo root and fire on
    ColdLight files.
- 2026-10-22 — Step 0s rewritten to one styling model after a full read of components, blocks and call sites; D1–D6 approved by the owner (PL-001 and PL-007 unparked). 0s.1–0s.3 done (`285224ac`, `efdd9820`, `fd8ca972`).
- 2026-10-22 — 0s.4 done: Button is the first kind on its generated CSS. Found on the way: disabled Buttons never dimmed (the class map's `disabled:` variant needs the `disabled` attribute, which `useButton` does not set); the kind's `state.disabled` now dims them, as D3 rules for dead styling. SD5 reads `$value` objects even inside `$extensions`, so data kept there is plain values. Button's header annotations stay until 0s.6 removes them with `scan-annotations.mjs`.
- 2026-10-22 — 0s.5 done: the family scope is generated (`styles/scopes/surface.css`, `--surface-role-*` per `[data-surface]`, neuro on `:root`); nothing reads it yet, so every look is unchanged. 0s.6 points kinds' surface variants at it.
- 2026-10-22 — 0s.6 actions batch done: toggle and toggle-group on family + role, identical to their old presets except disabled toggles dimming (D3). Found: ToggleGroup's test has 5 failures that predate this (it expects `items` rendered, `data-disabled`, `flex-row`/`flex-col`, none of which the component ever did; part of the failing-tests item); its `size` prop renders nothing. Dev loop: after a token build adds a kind's `@import`, the dev server serves the old CSS until a scanned source file changes.
- 2026-10-22 — 0s.6 card: 61 call-site presets became `surface` + `variant` (codemod, 30 files with Widget's 24 + 7 presets); 87 live cards: the 24 widgets the owner approved turned glass-deep, the other 63 identical; every old preset identical in emulation (20/20). Removed 9 Card `variant` values Card never read (8 × `outlined`, Carousel's elevated/default). `ComponentSurfaceProps` (the VPB's block-node vocabulary) is unchanged; Widget omits its `surface`/`preset`. Stale: `src/stories/shards/Button.stories.svelte` imports a `ButtonIntent` that does not exist (Storybook item).
- 2026-10-22 — 0s.6 surfaces done: dialog, popover, tooltip identical to their old presets (emulated); sheet's panel and close button identical live (Turso row editor), its overlay transparent as before. Found: Sheet spread the panel's family markers on every part, so its close button wore the panel's surface (a faint ring), kept as `part.close` pending the owner's review; `popover`-attribute overlays get the browser's canvas paint (Dialog's and AlertDialog's overlays show it today). Sheet's test has 5 failures that predate this.
- 2026-10-23 — **Log kind, LG1–LG3 done.**
  - **LG1 `111f55a3`:** parts take tones in kind files. Existing kinds were regenerated byte-identical.
  - **LG2 `c094f754`:** `useLog` and the log anatomy, with 7 browser tests on real geometry.
  - **LG3:** the `Log` component and `log.tokens.json`. The panel is a family role (default `elevated`); the text is mono at `font-size.sm`, the UI floor; lines have a hairline separator; each level is a part tone in a signal colour. 9 component tests.
  - Found:
    - ColdLight's test runner compiles no Tailwind and loads no ColdLight CSS, so component tests check structure and wiring, not layout. The following test gives the region its scroll inline, and the behaviour tests cover the geometry.
    - The token build's "filtered out token references" warning for `color.css` (48 references: `glass.*`, `matte.*`, `signal.*`, `text.*`) is the same with and without the log kind, so it predates this work.
    - `components/README.md` still describes the old recipe-class architecture.
  - LG4 (the Action log adopts `Log`) is plan 0008 R20b.
- 2026-10-24 — **0s.6 inputs: Select's open list gets a surface** (it had none — §0s "floating parts … have no surface"). Found through plan 0001 B3.6: the chat's agent picker listed its options over the session list, unreadable. `select.tokens.json` styles the `content` part as Popover's panel is (surface roles, `elevated` by default, the kind's radius and border width); `SelectContent` spreads `styleAttrs` and drops the class map's `rounded-md border`; the root gains `relative` (layout), so the list is as wide as its trigger instead of the nearest positioned ancestor. Trigger and root stay on the inline chain until their batch. Select's 7 tests pass; live: the picker's list is `oklch(0.18 0.015 240)` with the elevated shadow, 167 px under a 167 px trigger. Found: `coldlight-boundary.mjs` reports `raw-value` 1089 against a 574 baseline — none from this change; the bulk is restored debug and VPB code (`plugins/parasite/parasite.css` 124, `debug/TokenDebugOverlay.svelte` 94, `sys/debug/vpb/*`), and the ratchet is not in `lefthook.yml`, so the baseline predates the restore.
- 2026-11-03 — **0s.6 inputs: Switch reads on or off.** It had no look for either: the inline chain gave the track a dark fill in both states and the thumb no colour, and nothing moved the thumb, so a switch read the same on and off. Found through plan 0001 B6.3, where a note's switch decides what goes to an agent's company. `switch.tokens.json`: off, the variant's surface role from the family in scope, with the old presets mapped as Toggle's were (default → elevated; glass → glass + deep; stark → stark + glow; flat → flat + minimal; matte → neuro + solid); on, the primary role whatever the family (`state.checked`, a new generator state on `data-state="checked"`); the thumb at the text colour in both. `Switch.svelte` spreads `styleAttrs`; its Tailwind is layout only, including the thumb's travel, and it now sets no padding itself rather than relying on the app's reset, since a browser's default padding on the button pushed the thumb out of place. No caller passed `preset`, so there was nothing to convert (Turso's row form, Memory). InlineMessage's `tone` is still dead (D3): its warnings read as plain text until its status batch.
- 2026-10-24 — **CodeBlock reports a copy only when the clipboard took it.** `copyCode` called `onCopy` without waiting for `navigator.clipboard.writeText`, so a window without focus (or a refused permission) copied nothing and still said it had; it now reports `onCopy` once the clipboard accepts the text and the new `onCopyError` when it refuses (fail loud). Found through plan 0001 B3.7's "Copy this command". Code's 4 tests pass; live: a real click put the command on the system clipboard. Found: the code kind has no kind file, so `CodeBlock.CopyButton` renders as unstyled text under the code (its 0s.6 batch).
- 2026-11-26 — **Section "ColdLight as a full design system and engine" added** at owner direction (fix the notes so ColdLight is a real, full design system and engine; confirm what was restored). Evidence gathered read-only: the deletion audit of `main` (summer 2026-06..09: 512 of 522 deleted files back, 6 ColdLight token files lost; year: about 170 ColdLight files and 58,900 lines not back), a census of the package code (two live trees, the build reading the old one, the empty engine folders, the broken `ds:*` scripts, no catalog) and of all 135 notes (27 contradictions, owner rulings indexed), and `build.mjs --check` (232 outputs, 0 changed). Phases N1–N5, E1–E7, R1–R3 and decisions 1–8 await approval. No code or note changed.
- 2026-11-30 — **The model ruled (M1–M9)** at the top of the 2026-11-26 section: 11 axes spelled one way; 11 semantic axis files; six kind-file sections with axis keys plus `box`; accessibility cross-cutting (behaviors, generator, validator); attribute-only states in a fixed order under `:where()`; per-kind CSS imports so a build bundles only used kinds; one copy of each kind in ColdLight, looks colocated with features. §0s D2 kept: `danger` stays a Button variant, `tone` stays with status kinds. Conflicts K1–K9 listed and alignment phases A1–A8 set. A1 (this plan, `ADR-001-RENDER-FORGE.md`, both ColdLight `CLAUDE.md` files, `cl-primitive-verify`) done the same day. Open: the animation axis.
- 2026-11-30 — **A2a done: the files are keyed by the 11 axes.** The owner ruled the file shape (sub-value groups, border `sides`, `box` in base/size/part, focus/cursor/pointer-events to the cross-cutting rules), recorded under M3. A2 split into A2a–A2d after measuring:
  - Kind files used 34 keys, of which 16 are not axes. They had 156 literal values; the presets have 1,161.
  - `$extends` deep-merges presets into variants, so presets and kind files had to change shape together.
  - `--focus-ring`, `--focus-offset`, `--hover-filter` and `--active-filter` are defined nowhere. Interactive kinds draw a `currentColor` ring and a brightness filter on hover.

  The re-key is proven by every CSS output staying byte-identical (232, 0 changed). Only `PresetRecord`'s type tree and the manifest's paths changed, to the new source shape. Variable names and the type id lists are unchanged.

  Found:
  - Every preset's `background-image` is `none` and every `background-alpha` is `1`: the inline chain's own fallbacks. They are kept as pending. Owner 2026-12-01 (M10): they stay, and the proposal to remove them is withdrawn.
  - `retro`'s `cl-crt-flicker 0.1s steps(2, end) infinite` runs about 10 cycles a second. If it flashes, it breaks WCAG 2.3.1; it is for the M5 validator.
  - The build still reads the old tree's kind files (`src/lib/design/components`). The package copies were rewritten to stay byte-identical (E1).
- 2026-11-30 — **A2b built: cross-cutting rules out of the kind files.** The generated CSS changes, reviewed line by line, are:
  - per-kind focus outlines, cursors and `pointer-events` removed;
  - `border-bottom` / `border-top` / `border-left-*` became `border-block-end` / `border-block-start` / `border-inline-start-*`;
  - `padding` / `margin` / `padding-bottom` became `padding-block` + `padding-inline`, `margin-block` + `margin-inline` and `padding-block-end`;
  - 22 surfaces gained the forced-colors edge;
  - `kinds/base.css` is new.

  What the owner should see:
  - Switch, Toggle and Tree focus rings turn from `currentColor` to `border.focus`.
  - Menu items show the ring as well as their highlight, since they had `outline-style: none`.
  - The Tree root and FactoryBoard's whole section lose a pointer cursor they should never have had; their items and buttons keep one.

  Found:
  - Without `pointer-events: none`, a disabled Card link still navigated, so a disabled link now drops its `href` (APG). Button, Toggle and Switch already drop the caller's click while disabled.
  - A bare alias to a `{value, unit}` dimension needs `$type: dimension`, or the expand rule splits it.
  - Open, not touched: NavItem passes its `href` while disabled, so a disabled NavItem link navigates (it never had `pointer-events: none`).
  - The biome config ignores `scripts/build/styledictionary/`, so its scripts are not linted.
- 2026-12-01 — **W0 done: ColdLight's workshop runs from its package.**
  - Built: `packages/coldlight/.storybook/{main,preview}.ts` and `preview.css`
    (Tailwind, then `index.css`, the body's token colours), framework
    `@storybook/svelte-vite` 10.6.5, addons svelte-csf, a11y (`test: "error"`),
    docs and vitest. The Svelte and Tailwind plugins are added once: inside the
    Vitest run, a second Svelte compiled each component twice. Docs needs
    `react` / `react-dom` as dev dependencies (tooling only, as in the app). In
    `vitest.config.ts`, a `unit` and a headless `storybook` project.
  - Moved, imports switched to `#coldlight/*`: Button and Tree stories beside
    their components; `Configure.mdx`, `foundations/*.mdx`, `Panel.stories` and
    the welcome page's 16 assets to `stories/`. The app keeps the AgentHub,
    failure-recovery and composition stories.
  - Checks: both `storybook build`s pass; the workshop index lists 6 titles and
    20 entries. svelte-check reports 0 errors in ColdLight (5635 files), the
    app (6159) and the app's stories (4743).
  - Story tests: 2 pass and 12 fail, all on `color-contrast`, none unhandled.
    - 8 Button stories: the primary Button is 4.37:1 (`#eef7f5` on `#0079ba`;
      4.5 is required). Its tokens are shared, so the app's primary Buttons
      fail too. To be fixed in A3, on the owner's OK.
    - 4 Panel stories: Tailwind's `text-zinc-500` on dark surfaces, 3.07–3.22:1.
      Fixed when S0 rebuilds Panel as Foundations/Surfaces.
  - Found:
    - `PickerDialog` and `DynamicBackground` read the `--accent-primary-*`
      pointers that only the app's `app.css` defines, so they are unstyled in
      ColdLight's workshop (A4 moves that layer into the semantic files).
    - Storybook 11.0.0 was released today. Upgrading is its own phase.
    - The S0 content rewrites (welcome page, Provider and Terminology pages,
      Panel → Surfaces) are still to do.
- 2026-12-01 — **M14 ruled; T0, T1a–T1z and L1 proposed.** The owner: ColdLight
  first, JSON the only authored source, schema-forced, Tailwind registered
  from it for structure, and sections named once for chat, the site and drag
  and drop (both labels). The 11 axis files come first. Found while checking
  the disk (K10–K14): two ColdLights, with the build reading the restored
  app copy; 26 token files (1,712 tokens, the light mode among them) that the
  build never reads; two older Style Dictionary configs; docs describing
  axis files that do not exist; three names for each shell region. Nothing
  moved or deleted. T0 waits on the owner's move-or-freeze choice.
- 2026-12-02 — **T0a done: the build reads ColdLight's sources from the package.**
  Owner: "do mv". The token sources moved with `git mv` to
  `packages/coldlight/tokens/` (182 files, provenance rows updated), and the
  kind files are read from `packages/coldlight/components/`. Every output was
  byte-identical after the move. Found on the way: the app's CSS still comes
  from the restored copy (`app.css` imports `lib/design/index.css`), which the
  build keeps mirrored; that is T0b, with the owner on screen. A third,
  unread copy of the presets sits under the build scripts (T0c).
