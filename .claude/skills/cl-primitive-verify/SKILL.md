---
name: cl-primitive-verify
description: Verify a ColdLight kind (behavior, primitive, component, kind file) against the current gold standard — ADR-001 and plan 0006 M1–M9
user-invocable: true
disable-model-invocation: false
argument-hint: "<kind name, e.g. 'button', 'dialog', or 'all'>"
---

# ColdLight Kind Verification

Verify kind: $ARGUMENTS

## What This Skill Does

Checks one ColdLight kind against the current model, read from the code. The rules come from
`packages/coldlight/ADR-001-RENDER-FORGE.md` (amended 2026-11-30) and plan 0006
(`.plan/0006-desktop-coldlight--rebuild-preset-system.md`: M1–M9 and §0s). If this skill and
those sources disagree, the sources win and this skill is out of date: say so.

If `$ARGUMENTS` is "all", verify every folder in `packages/coldlight/components/` and
`packages/coldlight/primitives/`, and produce a summary table.

Report only what the files show, with file:line. Never mark PASS from memory.

## The Layers

```text
behaviors/<group>/<kind>/        — use-<kind>.svelte.ts, <kind>.anatomy.ts, <kind>.types.ts, index.ts
primitives/<kind>/               — <kind>.spec.ts (a11y spec), anatomy + types re-exported, index.ts,
                                   optional headless <Kind>.svelte (semantic element + ARIA, no styling)
components/<kind>/               — <Kind>.svelte, <kind>.tokens.json, <kind>.generated.ts,
                                   <kind>.types.ts, <Kind>.test.ts, index.ts
```

## Verification Checklist

### 1. Behavior — `behaviors/<group>/<kind>/use-<kind>.svelte.ts`

- [ ] Svelte 5 runes only (no `writable`, `readable`, `$:`)
- [ ] Spreads its anatomy's attrs into every slot it returns
- [ ] ARIA per the APG pattern linked in its JSDoc; no redundant role on a native element
      (e.g. `role="button"` on `<button>`)
- [ ] Keyboard handling the APG pattern requires
- [ ] Emits the state attributes it supports: `data-hovered`, `data-pressed`,
      `data-focus-visible`, `data-selected`, `data-disabled`, `data-open`. Not `data-state` for
      these states
- [ ] Disabled: native `disabled` on native controls, unless the caller asked for a focusable
      disabled control
- [ ] No DOM queries (`document.querySelector`); no third-party headless UI imports
- [ ] Shared utilities: report the import paths. Their home (`_internal/`, `_shared/`) is OPEN in
      `.claude/plans/coldlight-recovery/01-rulings.md` §1.2. Report them, but don't fail on them

### 2. Primitive — `primitives/<kind>/`

- [ ] `<kind>.spec.ts` via `definePrimitive`: slots, roles, `ariaAttrs`, keyboard, focus
      strategy, APG link
- [ ] The spec's slots match the behavior's anatomy, and the behavior implements what the spec says
- [ ] Headless `.svelte`, if present: semantic element + ARIA, no `<style>`, no classes that
      style anything (preflight `aria-primitives`, `no-style-primitives`)
- [ ] File names: report any that differ from `COMPOSITION-CONTRACT.md` (`<kind>.types.ts`)

### 3. Kind file — `components/<kind>/<kind>.tokens.json`

- [ ] Sections only `base`, `variant`, `size`, `tone`, `state`, `part`, in that order
- [ ] Keys inside sections: only the 11 axis names (`backgroundColor`, `backgroundBlur`,
      `shadow`, `border`, `animation`, `transition`, `typography`, `gradient`, `color`,
      `borderRadius`, `opacity`), plus `box` in `size` and `part` (`height`,
      `paddingInline`, `paddingBlock`, `gap`, `iconSize`)
- [ ] Every value is an alias (`{…}`); no literal colors, sizes or shadows
- [ ] Composites are DTCG objects; a `shadow` is an object or a list of layer objects, never a
      CSS string
- [ ] `tone` only on status kinds (plan 0006 §0s D2)
- [ ] No focus outline, cursor or forced-colors edge in the file: the generator's `kinds/base.css`
      and the surface edge own them (plan 0006 M5)
- [ ] Every look in the file is emitted, used or not (plan 0006 M10). A look held as data
      (`$extensions … unused`) is a finding: it moves into its section so dev loads it. Never
      report a look for removal because no caller renders it

### 4. Component — `components/<kind>/`

- [ ] `<Kind>.svelte` uses the behavior, and `styleAttrs` is spread last; no inline `style`, no
      `renderForge` or `cssVarString`
- [ ] Caller props merged with `mergeProps` before `styleAttrs`, so a caller cannot replace visuals
- [ ] `class` carries layout only; no Tailwind visuals (color, shadow, radius, opacity, font)
- [ ] Look props only: `variant`, `tone`, `fillStyle`, `size`, `role`, `surface`; never
      `preset`, `intent` or per-axis props
- [ ] Every slot the anatomy declares is rendered
- [ ] `<kind>.types.ts` imports the generated unions; nothing hand-declares them again
      (check `schema.ts`, `tokens.ts`, header annotations)
- [ ] Color is never the only signal (danger and status tones also carry icon or text)
- [ ] Imports its kind CSS (plan 0006 A6; report as pending until A6 lands)
- [ ] `<Kind>.test.ts` exists and passes

### 5. Zero Tolerance

- [ ] ZERO `any`
- [ ] ZERO third-party headless UI imports or directives (`use:melt`)
- [ ] ZERO imports from deleted paths (`coldlight/`, `dsadapters/`, `taxonomy/`, `api/`,
      `registry/`, `recipes/`)
- [ ] ZERO bucket folders created by this kind (`_shared`, `common`, `helpers`, `misc`)

## Execution

1. Read every file in the kind's behavior, primitive and component folders in full.
2. Check each item against the file content, with file:line.
3. Run the checks:
   - `cd packages/coldlight && pnpm check`
   - `cd interfaces/desktop && pnpm ds:tokens:check`
   - the kind's tests
4. Paste their raw output.

## Output Format

```text
VERIFY: <kind>
  Behavior:       [PASS/FAIL] <file:line details>
  Primitive:      [PASS/FAIL] <details>
  Kind file:      [PASS/FAIL] <details>
  Component:      [PASS/FAIL] <details>
  Zero Tolerance: [PASS/FAIL] <details>
  Open (not failed): <shared-utility home, kind CSS import until A6>
  RESULT: GOLD STANDARD / NEEDS WORK
```

## What This Skill Does NOT Check

- Visual rendering on screen. That's `/coldlight-verify`, with the owner's eyes.
- Storybook stories.
- The generator and validators themselves (plan 0006 A2).
