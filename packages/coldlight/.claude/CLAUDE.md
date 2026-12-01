# Claude Instructions for ColdLight

> **Read this first when working on ColdLight.**
> **The owner is in charge. ColdLight serves the owner's vision.**

---

## The One Rule

**ADR-001 is the source of truth. Read `ADR-001-RENDER-FORGE.md` (this package's root), then plan 0006's
model (`.plan/0006-desktop-coldlight--rebuild-preset-system.md`, M1–M9, and §0s).**

---

## Layers (LOCKED)

| Layer | Folder | What |
|-------|--------|------|
| **Behavior** | `behaviors/<group>/<kind>/` | WAI-ARIA APG. ARIA, keyboard, focus, and the state attributes `data-hovered`, `data-pressed`, `data-focus-visible`, `data-selected`, `data-disabled`, `data-open`. NO styling. |
| **Component** | `components/<kind>/` | THE PRODUCT. Behavior + `styleAttrs` + its generated kind CSS. What people import. |

**There is NO `ui/` folder inside ColdLight. NO dumb middle layer. The component IS the product.**
Features keep their own looks (`<feature>.tokens.json`) and composed UI beside them in the app's
`domains/`; they never copy a component.

**Primitives** (`primitives/{kind}/`) hold the kind's a11y spec and anatomy, and may ship a
headless `.svelte` where the primitive renders markup: semantic element + ARIA, no styling
(owner, 2026-10-22). The preflight checks enforce ARIA (`aria-primitives`) and no `<style>`
(`no-style-primitives`).

### Component Pattern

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

No inline style. `class` is layout only. Look props: `variant`, `tone` (status kinds), `fillStyle`,
`size`, `role`, `surface`. Never `preset`, `intent` or per-axis props.

## 11-Axis Visual System

`backgroundColor`, `backgroundBlur`, `shadow`, `border`, `animation`, `transition`, `typography`,
`gradient`, `color`, `borderRadius`, `opacity`: one DTCG `$type` each, spelled the same everywhere.

- Kind file `<kind>.tokens.json`: sections `base`, `variant`, `size`, `tone`, `state`, `part`, in
  that order. Keys are axis names plus `box` (size and part only). Values are aliases, and
  composites are DTCG objects.
- Semantic tokens: 11 files, `semantic/<axis>.tokens.json`, purpose-named.
- Six families (`data-surface` scope): neuro, glass, retro, chrome, flat, stark.
- Accessibility is cross-cutting, not an axis: behaviors, generator (focus ring, reduced motion,
  forced colors) and validator (contrast).

## Key Files

| File | Purpose |
|------|---------|
| `ADR-001-RENDER-FORGE.md` | THE architecture. Read first. |
| `renderforge/attrs.ts` | `styleAttrs()` — data attributes only |
| `renderforge/index.ts` | Public API barrel |
| `interfaces/desktop/scripts/build/styledictionary/kind-css.mjs` | Kind file → CSS generator |
| `components/<kind>/<kind>.tokens.json` | The kind's only visual source |

## Banned

- `ui/` folder — deleted, over-engineered
- `useColdLight()` — deleted
- `registerRecipe()` — deleted
- `recipes/` folder — deleted
- `registry/` folder — deleted
- `style-macro/` folder — renamed to `renderforge/`
- `StyleMacro` — renamed to `renderForge()`
- `resolveMacro()` — renamed to `renderForge()`
- Inline `renderForge()` / `cssVarString` in new or converted components — use `styleAttrs`
- `preset` / `intent` props — use the look props above
- Zod component schemas — deleted, use const literal + ComponentDef
- `.schema.ts` files in components — deleted
- `.props.ts` files in primitives — deleted
- JS `recipe.ts` in component folders — deleted
- `ColdLightProps` / `PreparedComponentProps` — deleted
- Hardcoded colors in components — never
- CSS property names or literals as kind-file keys or values
- Shorthand transforms in SD5 — removed
- Third-party headless UI libraries in product code
- `any` types
- jsdom testing
- Inventing CSS variable names without checking SD5 output

---

**ColdLight is the public API. The owner directs ColdLight. ColdLight directs everything else.**
