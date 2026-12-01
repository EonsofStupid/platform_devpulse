# ADR-001: ColdLight Visual Resolution Architecture

**Status:** ACCEPTED — IRREVERSIBLE
**Date:** 2026-03-21
**Updated:** 2026-03-22 (2-layer enterprise pattern, 11-axis DTCG)
**Amended:** 2026-11-30 — aligned to the owner's rulings of 2026-10-22 (plan 0006 §0s, D1–D6) and 2026-11-30 (plan 0006 M1–M9). The amendment replaces this file's March component, recipe, renderer and glue-CSS sections, which no longer match the code. The decision, the layers and the 11-axis table are unchanged.
**Replaces:** useColdLight(), resolveVisual(), registerRecipe(), 8-axis encoding, per-component visual resolution, 3-layer model, ui/ folder

---

## Decision

Style Dictionary 5 is the engine. Behavior and accessibility are ColdLight-owned hooks. A component is the product: it joins its behavior to generated CSS through data attributes. No dumb middle components. No ui/ folder inside ColdLight.

---

## Layers (LOCKED)

| Layer | Folder | Responsibility |
|-------|--------|---------------|
| **Behavior** | `behaviors/<group>/<kind>/` | WAI-ARIA APG. Roles, `aria-*`, keyboard, focus, and the state attributes (below). Returns attrs to spread. NO styling. |
| **Primitive** | `primitives/<kind>/` | The kind's a11y spec and anatomy; may ship a headless `.svelte` (semantic element + ARIA, no styling; owner 2026-10-22). |
| **Component** | `components/<kind>/` | THE PRODUCT. What people import. Behavior + `styleAttrs` + the kind's generated CSS. |

Features never copy a component. A feature keeps its own looks (`<feature>.tokens.json`) and its composed UI beside it, in the app's `domains/` (plan 0006 §5, M8).

### Component

```text
components/<kind>/
  <Kind>.svelte           — behavior + styleAttrs. Layout classes only.
  <kind>.tokens.json      — the kind file (below). The only visual source.
  <kind>.generated.ts     — generated: variant / size / tone unions and defaults
  <kind>.types.ts         — public props; imports the generated unions
  <Kind>.test.ts
  index.ts                — public API
```

```svelte
<script lang="ts">
  import { useButton } from "#coldlight/behaviors/inputs/button/index.js";
  import { styleAttrs } from "#coldlight/renderforge/index.js";
  import { mergeProps } from "#coldlight/utils/merge-props.js";
  import { BUTTON_DEFAULTS } from "./button.generated.js";
  import type { ButtonProps } from "./button.types.js";

  let { variant = BUTTON_DEFAULTS.variant, size = BUTTON_DEFAULTS.size,
        children, class: className, ...rest }: ButtonProps = $props();
  const button = useButton({ /* behavioral props as getters */ });
  const rootProps = $derived(mergeProps(button.root, rest));
</script>

<button {...rootProps} {...styleAttrs({ kind: "button", variant, size })} class={className}>
  {@render children?.()}
</button>
```

`mergeProps` chains the caller's handlers with the behavior's. `styleAttrs` is spread last, so a caller cannot replace the component's visuals. `class` is layout only.

### Look props (plan 0006 §0s.2)

`variant` (role or emphasis), `tone` (status kinds only), `fillStyle`, `size`, `role` (type roles), `surface` (family scope). `preset`, `intent`, style strings and per-axis props are not part of the API.

---

## 11-Axis Visual System (LOCKED)

Every axis = 1 real DTCG `$type`. No invented types. No gaps.

| # | Axis | DTCG `$type` | CSS Property | Composite? |
|---|------|-------------|-------------|------------|
| 1 | `backgroundColor` | `color` | `background-color` | No |
| 2 | `backgroundBlur` | `dimension` | `backdrop-filter: blur()` | No |
| 3 | `shadow` | `shadow` | `box-shadow` | Yes — color, offsetX/Y, blur, spread, inset |
| 4 | `border` | `border` | `border` | Yes — color, width, style |
| 5 | `animation` | `duration` | `animation` | No |
| 6 | `transition` | `transition` | `transition` | Yes — duration, delay, timingFunction |
| 7 | `typography` | `typography` | `font-*`, spacing, height | Yes — fontFamily, fontSize, fontWeight, letterSpacing, lineHeight |
| 8 | `gradient` | `gradient` | `background-image` | Yes — array of color stops |
| 9 | `color` | `color` | `color` (foreground) | No |
| 10 | `borderRadius` | `dimension` | `border-radius` | No |
| 11 | `opacity` | `number` | `opacity` | No |

The axis name is spelled exactly as above in file names, token keys and generator code. CSS property names appear only in generated CSS. Expanded, the axes give 19 CSS properties.

Axis 5 is open (plan 0006 M9): DTCG has no animation type. Recommended: the axis holds the duration, and the kind file's `state` section names the keyframes.

### Composite Expansion (SD5 `expand: true`, NO shorthand transforms)

Composites are authored as DTCG objects, never as CSS strings. SD5 expands each into named sub-properties. A `shadow` value is a list of layers (depth, bevel, glow), written as one `box-shadow`.

### Token files (plan 0006 M2)

| Tier | Files | Holds |
|------|-------|-------|
| Primitives | grouped by raw value type | raw values; the only place a literal may appear |
| Semantic | exactly 11: `semantic/<axis>.tokens.json` | purpose-named tokens (surface, raised, accent, danger …) aliasing primitives |
| Presets | six families: `presets/<family>.tokens.json` | each family's roles |
| Kind | `components/<kind>/<kind>.tokens.json` | the kind file |
| Feature | `<feature>.tokens.json` beside the feature | a feature's own looks |

Layout values (space, size, breakpoint, z-index) are primitives that Tailwind reads for layout; they are not axes.

### The kind file (plan 0006 M3)

Six sections, always in this order: `base`, `variant`, `size`, `tone`, `state`, `part`. Inside a section, the only keys are the 11 axis names plus `box` (in `size` and `part` only: `height`, `paddingInline`, `paddingBlock`, `gap`, `iconSize`). Every value is an alias.

```json
{
  "button": {
    "variant": {
      "primary": {
        "backgroundColor": { "$value": "{backgroundColor.accent}" },
        "shadow":          { "$value": "{shadow.glow}" },
        "border":          { "$value": "{border.strong}" }
      }
    },
    "size": {
      "md": {
        "typography": { "$value": "{typography.label.md}" },
        "box":        { "height": { "$value": "{size.10}" }, "paddingInline": { "$value": "{space.4}" } }
      }
    }
  }
}
```

---

## States and accessibility (cross-cutting, never an axis)

| Rule | Owner |
|------|-------|
| Roles, `aria-*`, keyboard; state attributes `data-hovered`, `data-pressed`, `data-focus-visible`, `data-selected`, `data-disabled`, `data-open` | behaviors |
| States selected by those attributes only (no `:hover` / `:active`), emitted hover → focus-visible → pressed → selected → open → disabled, inside `:where()` | generator |
| One global focus ring (color, width, offset) as an `outline` on `[data-focus-visible]` | generator |
| `prefers-reduced-motion` sets animation and transition to zero | generator |
| `forced-colors`: a transparent border in every kind's `base` | generator |
| Contrast ≥ 4.5:1 per variant × tone × state; no flashing over 3 per second | validator |
| Color is never the only signal | component |

---

## Renderer

`styleAttrs` (`renderforge/attrs.ts`) returns data attributes only: `data-kind`, `data-variant`, `data-size`, `data-tone`, `data-surface`. Generated CSS does the rest. No inline custom properties. The inline `renderForge` chain remains only on kinds not yet moved, and retires with plan 0006 §0s.9.

`data-surface` sets the family scope; the nearest scope wins by inheritance (plan 0006 §0s.5).

---

## Assembly Responsibility

| Concern | Who |
|---------|-----|
| Token storage | DTCG JSON — composites as objects |
| Token → CSS | SD5 — `expand: true`; kind files through `kind-css.mjs` |
| Selectors | `[data-kind]`, `[data-slot]`, `[data-variant]`, `[data-size]`, `[data-tone]`, state attributes, `[data-surface]` scopes |
| ARIA + keyboard + focus + state attributes | Behaviors — WAI-ARIA APG |
| Structure + layout classes | Component |
| Shipping | Foundation CSS whole; each component imports its kind CSS, so a build bundles only used kinds and dev has the full library |

---

## What Is DELETED

| Deleted | Why |
|---|---|
| `ui/` folder | Over-engineered third layer. Component IS the product. |
| `useColdLight()` | Per-component hook. |
| `resolveVisual()` | Per-component resolution. |
| `registerRecipe()` / `recipes/` JS | Recipes are DTCG kind files. |
| `registry/` folder | Old 8-axis system. |
| `_schema/` folder | References deleted modules. |
| JS `recipe.ts` files | Visual classes in JS. |
| `*.visual.ts` / `compiled-base.ts` | Looks are in token JSON. |
| `ColdLightProps` / `PreparedComponentProps` | Components extend ComponentProps. |
| 8-axis encoding | Replaced by 11-axis DTCG. |
| 3-layer model | Replaced by behavior + component. |
| Dumb middle components | Over-engineered. |
| Shorthand transforms in SD5 | Removed. Expand only. |

Items retired by the 2026-10-22 model (inline chain, `INTENT_MAP`, `KIND_FAMILIES`, per-kind `tokens.ts`, `VisualAxisProps`) leave per plan 0006 §0s.9, each with proof and the owner's OK.

## What Stays

| Asset | Why |
|---|---|
| DTCG JSON tokens | Source of truth. |
| SD5 pipeline (`expand: true`) | The engine. |
| Behaviors | ARIA, keyboard, focus, state attributes. |
| Anatomy (`createAnatomy`) | Slot declaration. |
| `data-kind` / `data-slot` + look and state attributes | The styling contract. |

---

## Checklist — Per Component

- [ ] Behavior exists and emits the state attributes it supports
- [ ] Anatomy declared; every declared slot rendered
- [ ] Kind file: six sections in order, axis keys plus `box`, aliases only
- [ ] Generated unions used by `<kind>.types.ts`; nothing hand-declared twice
- [ ] Component spreads `{...rest}` first, then behavior and `styleAttrs`; layout classes only
- [ ] ZERO literal colors, shadows or sizes in the component
- [ ] Component imports its kind CSS
- [ ] Validators pass (axis keys, no literals, contrast)
- [ ] `pnpm check` — zero errors
- [ ] `pnpm ds:tokens:check` — clean
- [ ] Tests pass; owner sees it on screen

---

## Decision Record

**Decided by:** Owner
**Rationale:** 2-layer pattern (hooks + styled components) is the enterprise standard in 2026. React Spectrum S2, Ark UI, Radix — none use a third layer. The 3-layer split was over-engineering. Behaviors + generated CSS give full ARIA compliance + full visual control + VPB integration in the minimum possible architecture. 11 axes cover every visual concern. Every axis = real DTCG type.
**Irreversible:** Yes.

---

**ColdLight is the public API. The owner directs ColdLight. ColdLight directs everything else.**
