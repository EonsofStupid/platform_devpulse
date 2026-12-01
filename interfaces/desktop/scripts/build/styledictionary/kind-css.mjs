/**
 * @file kind-css.mjs
 * @package @devpulse/coldlight
 *
 * Generates a ColdLight kind's CSS and its typed variant/size/tone unions
 * from the kind's colocated tokens file, `components/<kind>/<kind>.tokens.json`
 * (plan 0006 §0s). The file's top group is the kind:
 *
 *   <kind>.$extensions["com.coldlight"]  { accepts: [concern…], defaults: { variant, size, tone }, slot? }
 *                                        `slot` scopes every rule to that part, [data-slot="<slot>"]
 *   <kind>.base.<property>               every element of the kind
 *   <kind>.variant.<name>.<property>     [data-variant="<name>"]; may `$extends` a preset, or name a
 *                                        surface role in its `$extensions["com.coldlight"].role`
 *                                        to read the family in scope (`--surface-role-<role>-*`)
 *   <kind>.size.<name>.<property>        [data-size="<name>"]
 *   <kind>.tone.<name>.<property>        [data-tone="<name>"]
 *   <kind>.state.<state>.<property>      hover, active, focus-visible, pressed, selected, checked, open, disabled
 *   <kind>.part.<slot>.<property>        another part of the kind, [data-slot="<slot>"]; its own
 *                                        custom properties `--<kind>-<slot>-<property>`
 *   <kind>.part.<slot>.tone.<name>.<property>
 *                                        that part with [data-tone="<name>"] (e.g. a log line's
 *                                        level); the same custom properties, set per tone
 *   <kind>.part.<slot>.state.<state>.<property>
 *                                        that part in a state (e.g. a menu item on hover); the same
 *                                        custom properties, set under the state's selector
 *
 * Token names are the 11 axes (ADR-001, plan 0006 M1): `<axis>`, or
 * `<axis>.<sub-value>` for a composite axis changed in part (`border.color`,
 * `typography.fontSize`), plus the component's own `box` (base, size and part
 * only). `AXES` and `BOX` map each to the CSS property it writes; CSS names
 * appear only in the output. `gradient` means `background-image`.
 * Each becomes the kind's custom property `--<kind>-<property>`, set by its
 * section's selector, and one rule on the kind reads them into the CSS
 * properties. Later sections win: base < variant < size < tone < state. A
 * value that references another token becomes `var(--that-token)`, so
 * semantic and theme layers keep flowing through.
 *
 * `PENDING` names the CSS-named keys still in the files that are not axes:
 * the presets' `background-image` / `background-alpha` serve only the inline
 * chain and retire with it (§0s.9). Any other key throws. Focus ring, cursor
 * and reduced motion are every kind's (`kindBaseCss`), never a kind file's.
 *
 * A kind's root (`$extensions["com.coldlight"].sides`) or a part (its own
 * `$extensions["com.coldlight"].sides`) may draw its border on some sides
 * only: `blockStart`, `blockEnd`, `inlineStart`, `inlineEnd`. Its border
 * tokens then write `border-<side>…`.
 *
 * A family role carries every preset axis. What a variant inherits from one
 * through `$extends` is filtered by the kind's `accepts` (render-base.css's
 * concerns; motion is universal); what the kind file declares itself always
 * applies.
 */

import { readFileSync } from 'node:fs';

const EXT = 'com.coldlight';
const SECTIONS = ['base', 'variant', 'size', 'tone', 'state', 'part'];
const PROPERTY_ALIAS = { gradient: 'background-image' };
/** The properties that paint a surface, which forced colors drop. */
const SURFACE_PROPERTIES = new Set(['background-color', 'box-shadow', 'gradient']);
const CSS_WIDE = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

/** The preset axes each concern takes from a family role (render-base.css's family split). */
export const CONCERN_AXES = {
	surface: ['background-color', 'border-color', 'box-shadow', 'gradient'],
	text: ['color', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'line-height'],
	frame: ['border-radius', 'border-width', 'border-style'],
	overlay: ['backdrop-filter'],
	layout: ['gap'],
	interactive: [],
};

/** Motion axes apply to every kind (render-base.css's universal `[data-kind]` rule). */
export const MOTION_AXES = ['opacity', 'animation', 'transition-duration', 'transition-timing-function'];

/** CSS for each state a kind's tokens may give. */
export const STATE_SELECTORS = {
	hover: ':hover',
	active: ':active',
	'focus-visible': ':focus-visible',
	pressed: '[data-pressed]',
	selected: '[data-selected]',
	checked: '[data-state="checked"]',
	open: '[data-open]',
	disabled: ':is(:disabled, [data-disabled], [aria-disabled="true"])',
};

/**
 * Rules a kind gets for accepting the interactive concern (render-base's former `[data-cl-interactive]`).
 * Focus ring and cursor are every kind's (`kindBaseCss`). The brightness filters read variables
 * defined nowhere; they become per-kind state looks in plan 0006 A2d.
 */
function interactiveRules(sel) {
	return [
		`${sel} {\n\t-webkit-tap-highlight-color: transparent;\n}`,
		`${sel}:hover {\n\tfilter: var(--hover-filter, brightness(1.1));\n}`,
		`${sel}:active {\n\tfilter: var(--active-filter, brightness(0.9));\n}`,
	];
}

/** Every element a kind, feature or part styles. */
const STYLED = '[data-kind], [data-ui], [data-slot]';

/**
 * The cross-cutting rules every kind shares (plan 0006 M5): accessibility is
 * not an axis, so no kind file sets these. Zero specificity, so a kind's own
 * rules and the layer order decide everything else.
 */
export function kindBaseCss() {
	const all = (inner) => `:where(:is(${STYLED}):is(${inner}))`;
	return [
		'/* AUTO-GENERATED by scripts/build/styledictionary/build.mjs — DO NOT EDIT.',
		' * The rules every kind shares (plan 0006 M5). */',
		'',
		'/* One focus ring, an outline so forced colors keep it (border.focus, borderWidth.thin, outlineOffset.md). */',
		`:where(${STYLED}):focus-visible {\n\toutline: var(--border-width-thin) solid var(--border-focus);\n\toutline-offset: var(--outline-offset-md);\n}`,
		'',
		'/* The cursor follows the role the behavior sets; menus and listboxes keep the arrow. */',
		`${all('button, a[href], summary, [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="treeitem"]')} {\n\tcursor: pointer;\n}`,
		`${all('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"]')} {\n\tcursor: default;\n}`,
		`${all(':disabled, [data-disabled], [aria-disabled="true"]')} {\n\tcursor: not-allowed;\n}`,
		'',
		'/* Reduced motion: animations and transitions end at once; end states and events still happen. */',
		`@media (prefers-reduced-motion: reduce) {\n\t:where(${STYLED}),\n\t:where(${STYLED})::before,\n\t:where(${STYLED})::after {\n\t\tanimation-duration: 0.01ms !important;\n\t\tanimation-iteration-count: 1 !important;\n\t\ttransition-duration: 0.01ms !important;\n\t\tscroll-behavior: auto !important;\n\t}\n}`,
		'',
	].join('\n');
}

/** Logical border sides a part or kind may name (`$extensions["com.coldlight"].sides`). */
const SIDES = { blockStart: 'block-start', blockEnd: 'block-end', inlineStart: 'inline-start', inlineEnd: 'inline-end' };

/** The CSS properties a property writes on an element whose border names its sides. */
function targetsOf(property, sides) {
	const target = PROPERTY_ALIAS[property] ?? property;
	const border = /^border(-(color|width|style))?$/.exec(target);
	if (!sides || !border) return [target];
	return sides.map((side) => `border-${SIDES[side]}${border[1] ?? ''}`);
}

/** The sides an element's metadata names, checked. */
function sidesOf(meta, at) {
	const sides = meta?.sides;
	if (sides === undefined) return undefined;
	if (!Array.isArray(sides) || sides.length === 0 || sides.some((s) => !(s in SIDES))) {
		throw new Error(`${at}: sides must list ${Object.keys(SIDES).join(', ')}`);
	}
	return sides;
}

/** The 11 axes (ADR-001): the CSS property each writes, or each sub-value's for a composite axis. */
export const AXES = {
	backgroundColor: 'background-color',
	backgroundBlur: 'backdrop-filter',
	shadow: 'box-shadow',
	border: { color: 'border-color', width: 'border-width', style: 'border-style' },
	animation: 'animation',
	transition: { duration: 'transition-duration', delay: 'transition-delay', timingFunction: 'transition-timing-function' },
	typography: {
		fontFamily: 'font-family',
		fontSize: 'font-size',
		fontWeight: 'font-weight',
		letterSpacing: 'letter-spacing',
		lineHeight: 'line-height',
	},
	gradient: 'gradient',
	color: 'color',
	borderRadius: 'border-radius',
	opacity: 'opacity',
};

/** A composite axis given whole (a full DTCG value, not one sub-value) writes its CSS shorthand. */
export const SHORTHANDS = { border: 'border', transition: 'transition' };

/** The component's own box (plan 0006 M3): not an axis; base, size and part only. */
export const BOX = {
	height: 'height',
	minHeight: 'min-height',
	minWidth: 'min-width',
	paddingInline: 'padding-inline',
	paddingBlock: 'padding-block',
	paddingBlockEnd: 'padding-block-end',
	gap: 'gap',
	marginBlock: 'margin-block',
	marginInline: 'margin-inline',
	marginInlineStart: 'margin-inline-start',
};

/** CSS-named keys not yet moved to their home (see the file header): the presets' inline-chain pair. */
export const PENDING = new Set(['background-image', 'background-alpha']);

const BOX_SECTIONS = new Set(['base', 'size', 'part']);

/**
 * The CSS property a token's property path writes: `[axis]`, `[axis, sub-value]`,
 * `['box', key]` or a `PENDING` key. Anything else throws.
 * @param {string[]} prop the path below the section (and its name, part or state)
 * @param {string} at where, for the error
 */
export function cssPropertyOf(prop, at) {
	const [head, sub, ...rest] = prop;
	const fail = (why) => {
		throw new Error(`${at}: "${prop.join('.')}" ${why}`);
	};
	if (prop.length === 0) fail('has no property: a token sits under its section name, as <axis> or <axis>.<sub-value>');
	if (rest.length > 0) fail('is nested too deep (an axis, or axis.sub-value)');
	if (head === 'box') {
		if (sub !== undefined && Object.hasOwn(BOX, sub)) return BOX[sub];
		fail(`is not a box key (${Object.keys(BOX).join(', ')})`);
	}
	if (Object.hasOwn(AXES, head)) {
		const axis = AXES[head];
		if (typeof axis === 'string') {
			if (sub === undefined) return axis;
			fail(`is not an axis path (${head} has no sub-values)`);
		}
		if (sub === undefined && Object.hasOwn(SHORTHANDS, head)) return SHORTHANDS[head];
		if (sub !== undefined && Object.hasOwn(axis, sub)) return axis[sub];
		fail(`is not an axis path (${head} takes ${Object.keys(axis).join(', ')})`);
	}
	if (sub === undefined && PENDING.has(head)) return head;
	return fail(`is not one of the 11 axes (${Object.keys(AXES).join(', ')}) or box`);
}

const isTokenNode = (node) => node !== null && typeof node === 'object' && '$value' in node;

/** Each token below `node` as its property path, in file order. */
function propertyPaths(node, base = []) {
	const out = [];
	for (const key of Object.keys(node ?? {})) {
		if (key.startsWith('$')) continue;
		const child = node[key];
		if (isTokenNode(child)) out.push([...base, key]);
		else if (child !== null && typeof child === 'object') out.push(...propertyPaths(child, [...base, key]));
	}
	return out;
}

/** The CSS properties a group of axis tokens writes, in file order. */
export const propertiesIn = (node, at) => propertyPaths(node).map((prop) => cssPropertyOf(prop, at));

const keys = (node) => Object.keys(node ?? {}).filter((k) => !k.startsWith('$'));

/**
 * Where a kind token sits: its section, and for variant/size/tone/state its
 * name; for a part its slot and, under the part, `tone` / `state` and their
 * name; then its property path.
 */
function locate(path) {
	const [, section] = path;
	if (section === 'base') return { section, prop: path.slice(2) };
	if (section === 'part') {
		const slot = path[2];
		if (path[3] === 'tone' || path[3] === 'state') return { section, slot, within: path[3], name: path[4], prop: path.slice(5) };
		return { section, slot, prop: path.slice(3) };
	}
	return { section, name: path[2], prop: path.slice(3) };
}

/**
 * A predicate for the tokens of the kind files' own groups. Path-based: a
 * variant's tokens inherited through `$extends` keep their family file's path.
 * @param {Set<string>} kinds the kinds that have a kind file
 */
export const kindTokenFilter = (kinds) => (token) => kinds.has(token.path[0]) && SECTIONS.includes(token.path[1]);

/** The preset axes a kind takes from a family role. */
function acceptedAxes(kind, meta) {
	const accepts = meta?.accepts ?? [];
	for (const concern of accepts) {
		if (!(concern in CONCERN_AXES)) throw new Error(`${kind}: unknown concern "${concern}" in accepts`);
	}
	return new Set([...MOTION_AXES, ...accepts.flatMap((concern) => CONCERN_AXES[concern])]);
}

/** Whether the kind file itself declares the token at `path` (not inherited through `$extends`). */
function declares(group, path) {
	let node = group;
	for (const key of path) {
		if (node === null || typeof node !== 'object' || !(key in node)) return false;
		node = node[key];
	}
	return node !== null && typeof node === 'object' && '$value' in node;
}

/** The CSS value of a token: references become `var(--…)`, literals keep their transformed value. */
function cssValue(token, nameByPath) {
	const original = token.original?.$value;
	if (typeof original === 'string' && original.includes('{')) {
		return original.replace(/\{([^{}]+)\}/g, (match, ref) => {
			const name = nameByPath.get(ref);
			if (!name) throw new Error(`${token.path.join('.')}: unknown reference ${match}`);
			return `var(--${name})`;
		});
	}
	return String(token.$value);
}

/** The selector a section's token is set under. */
function selectorOf(sel, kind, token, attribute = 'data-kind') {
	const { section, slot, within, name } = locate(token.path);
	if (section === 'part') {
		const part = `[${attribute}="${kind}"][data-slot="${slot}"]`;
		if (within === undefined) return part;
		if (within === 'tone') return `${part}[data-tone="${name}"]`;
		if (!(name in STATE_SELECTORS)) throw new Error(`${kind}: unknown state "${name}" on part "${slot}"`);
		return `${part}${STATE_SELECTORS[name]}`;
	}
	if (section === 'base') return sel;
	if (section === 'state') {
		if (!(name in STATE_SELECTORS)) throw new Error(`${kind}: unknown state "${name}"`);
		return `${sel}${STATE_SELECTORS[name]}`;
	}
	return `${sel}[data-${section}="${name}"]`;
}

/** The CSS property a kind token writes. */
const propertyOfToken = (token) => cssPropertyOf(locate(token.path).prop, token.path.join('.'));

/**
 * What a variant that names a role reads from the family scope: each accepted
 * axis the scope defines, except properties the kind file declares itself
 * (in base, in any size, or in this variant), which are the kind's own.
 */
function roleReads(kind, group, name, accepted, scope) {
	const role = group.variant[name]?.$extensions?.[EXT]?.role;
	if (role === undefined) return [];
	if (!scope?.roles?.includes(role)) {
		throw new Error(`${kind}.variant.${name}: unknown role "${role}" (roles: ${scope?.roles?.join(', ') ?? 'none'})`);
	}
	const own = new Set([
		...propertiesIn(group.base, `${kind}.base`),
		...keys(group.size).flatMap((size) => propertiesIn(group.size[size], `${kind}.size.${size}`)),
		...propertiesIn(group.variant[name], `${kind}.variant.${name}`),
	]);
	return scope.axes.filter((axis) => accepted.has(axis) && !own.has(axis)).map((axis) => [axis, `var(--surface-role-${role}-${axis})`]);
}

/**
 * The CSS for one kind.
 * @param {{ allTokens: Array<Record<string, any>>, unfilteredAllTokens?: Array<Record<string, any>> }} dictionary Style Dictionary's dictionary
 * @param {string} kind
 * @param {{ accepts?: string[] }} meta the kind's `$extensions["com.coldlight"]`
 * @param {Record<string, any>} group the kind's group as its file declares it (before `$extends`)
 * @param {{ roles: string[], axes: string[] }} [scope] the family scope's roles and the axes it defines (surface-scopes.mjs)
 */
export function kindCss(dictionary, kind, meta, group, scope) {
	// A file's filter narrows `allTokens`; references may point anywhere.
	const everything = dictionary.unfilteredAllTokens ?? dictionary.allTokens;
	const nameByPath = new Map(everything.map((t) => [t.path.join('.'), t.name]));
	const accepted = acceptedAxes(kind, meta);
	// A multi-part kind styles the part its file names (anatomy's data-slot); the others are untouched.
	const attribute = meta?.attribute ?? 'data-kind';
	if (!['data-kind', 'data-ui'].includes(attribute)) throw new Error(`${kind}: invalid selector attribute`);
	const sel = `[${attribute}="${kind}"]${meta?.slot ? `[data-slot="${meta.slot}"]` : ''}`;
	/** selector → [custom property, value][] in source order */
	const blocks = new Map([[sel, []]]);
	/** properties the kind sets anywhere, in first-seen order */
	const consumed = [];
	const set = (selector, property, value) => {
		if (!blocks.has(selector)) blocks.set(selector, []);
		blocks.get(selector).push([`--${kind}-${property}`, value]);
		if (!consumed.includes(property)) consumed.push(property);
	};

	const tokens = dictionary.allTokens.filter((t) => t.path[0] === kind && SECTIONS.includes(t.path[1]));
	const emit = (token) => {
		const property = propertyOfToken(token);
		// Inherited from a family role and outside the kind's concerns.
		if (!accepted.has(property) && !declares(group, token.path.slice(1))) return;
		set(selectorOf(sel, kind, token, attribute), property, cssValue(token, nameByPath));
	};
	const variants = keys(group?.variant);
	for (const token of tokens.filter((t) => t.path[1] === 'variant' && !variants.includes(t.path[2]))) {
		throw new Error(`${token.path.join('.')}: its variant is not in the kind file`);
	}
	/** Other parts' rules (`part` section): their own custom properties, read in place. */
	const partRules = new Map();
	/** Elements that paint a surface, for the forced-colors edge. */
	const surfaces = new Set();
	for (const section of SECTIONS) {
		if (section === 'part') {
			// A part's own values first, then its tones, then its states, each refining the last.
			const parts = tokens.filter((t) => t.path[1] === 'part');
			const ordered = [
				...parts.filter((t) => t.path[3] !== 'tone' && t.path[3] !== 'state'),
				...parts.filter((t) => t.path[3] === 'tone'),
				...parts.filter((t) => t.path[3] === 'state'),
			];
			for (const token of ordered) {
				const selector = selectorOf(sel, kind, token, attribute);
				const slot = token.path[2];
				const property = propertyOfToken(token);
				const custom = `--${kind}-${slot}-${property}`;
				const value = cssValue(token, nameByPath);
				const targets = targetsOf(property, sidesOf(group.part?.[slot]?.$extensions?.[EXT], `${kind}.part.${slot}`));
				if (SURFACE_PROPERTIES.has(property)) surfaces.add(`[${attribute}="${kind}"][data-slot="${slot}"]`);
				if (!partRules.has(selector)) partRules.set(selector, []);
				// A CSS-wide keyword means the property itself; through a custom property it would mean the variable.
				if (CSS_WIDE.has(value)) partRules.get(selector).push(...targets.map((target) => [target, value]));
				else partRules.get(selector).push([custom, value], ...targets.map((target) => [target, `var(${custom})`]));
			}
			continue;
		}
		if (section !== 'variant') {
			tokens.filter((t) => t.path[1] === section).forEach(emit);
			continue;
		}
		// A variant's role reads come first; its own tokens follow.
		for (const name of variants) {
			const selector = `${sel}[data-variant="${name}"]`;
			for (const [property, value] of roleReads(kind, group, name, accepted, scope)) set(selector, property, value);
			tokens.filter((t) => t.path[1] === 'variant' && t.path[2] === name).forEach(emit);
		}
	}

	const block = (selector, decls) => `${selector} {\n${decls.map(([p, v]) => `\t${p}: ${v};`).join('\n')}\n}`;
	const rootSides = sidesOf(meta, kind);
	const read = (property) => targetsOf(property, rootSides).map((target) => [target, `var(--${kind}-${property})`]);
	// A property only states set is read only in those states: read on the kind, its
	// unset variable would override lower styles outside the state.
	const stateSelectors = new Set(Object.values(STATE_SELECTORS).map((s) => `${sel}${s}`));
	const persistent = new Set();
	for (const [selector, decls] of blocks) {
		if (!stateSelectors.has(selector)) decls.forEach(([custom]) => persistent.add(custom.slice(kind.length + 3)));
	}
	const rules = [block(sel, [...blocks.get(sel), ...consumed.filter((p) => persistent.has(p)).flatMap(read)])];
	if (meta?.accepts?.includes('interactive')) rules.push(...interactiveRules(sel));
	for (const [selector, decls] of blocks) {
		if (selector === sel) continue;
		const stateOnly = stateSelectors.has(selector) ? decls.map(([custom]) => custom.slice(kind.length + 3)).filter((p) => !persistent.has(p)) : [];
		rules.push(block(selector, [...decls, ...stateOnly.flatMap(read)]));
	}
	for (const [selector, decls] of partRules) rules.push(block(selector, decls));
	// Forced colors drop backgrounds, shadows and gradients: a surface keeps its edge as an
	// inset outline, which takes no space; the focus ring (higher specificity) still wins.
	if (consumed.some((p) => SURFACE_PROPERTIES.has(p))) surfaces.add(sel);
	if (surfaces.size > 0) {
		rules.push(
			`@media (forced-colors: active) {\n\t:where(${[...surfaces].join(', ')}) {\n\t\toutline: var(--border-width-hairline) solid CanvasText;\n\t\toutline-offset: calc(-1 * var(--border-width-hairline));\n\t}\n}`,
		);
	}
	return rules.join('\n\n');
}

/**
 * A kind file's group and metadata, read straight from the source; null when
 * the file has no top group named after its kind (not in the kind-file shape).
 * Invalid JSON, a section out of order or unknown, an unknown state, a key
 * that is not an axis, and `box` outside base, size and part throw.
 */
export function readKindFile(path, kind) {
	const json = JSON.parse(readFileSync(path, 'utf-8'));
	const group = json[kind];
	if (!group) return null;
	const sections = keys(group);
	for (const section of sections) {
		if (!SECTIONS.includes(section)) {
			throw new Error(`${path}: unknown section "${section}" (sections: ${SECTIONS.join(', ')})`);
		}
	}
	const order = sections.map((s) => SECTIONS.indexOf(s));
	if (order.some((index, i) => i > 0 && index < order[i - 1])) {
		throw new Error(`${path}: sections out of order [${sections.join(', ')}] (order: ${SECTIONS.join(', ')})`);
	}
	for (const state of keys(group.state)) {
		if (!(state in STATE_SELECTORS)) throw new Error(`${path}: unknown state "${state}"`);
	}
	/**
	 * Every key under `node` is a token on an axis or pending key, or a group of
	 * sub-value tokens: a composite axis, or box where allowed.
	 */
	const check = (node, section, at) => {
		for (const key of keys(node)) {
			const child = node[key];
			if (isTokenNode(child)) continue;
			const composite = key === 'box' || (Object.hasOwn(AXES, key) && typeof AXES[key] === 'object');
			if (!composite) throw new Error(`${path}: ${at}: unknown group "${key}" (a composite axis or box)`);
			if (key === 'box' && !BOX_SECTIONS.has(section)) throw new Error(`${path}: ${at}: box belongs in base, size or part`);
			for (const sub of keys(child)) {
				if (!isTokenNode(child[sub])) throw new Error(`${path}: ${at}.${key}.${sub}: a sub-value is a token`);
			}
		}
		for (const prop of propertyPaths(node)) cssPropertyOf(prop, `${path}: ${at}`);
	};
	check(group.base, 'base', 'base');
	for (const section of ['variant', 'size', 'tone', 'state']) {
		for (const name of keys(group[section])) check(group[section][name], section, `${section}.${name}`);
	}
	for (const slot of keys(group.part)) {
		const { tone, state, ...own } = group.part[slot];
		check(own, 'part', `part.${slot}`);
		for (const name of keys(tone)) check(tone[name], 'part', `part.${slot}.tone.${name}`);
		for (const name of keys(state)) {
			if (!(name in STATE_SELECTORS)) throw new Error(`${path}: part "${slot}": unknown state "${name}"`);
			check(state[name], 'part', `part.${slot}.state.${name}`);
		}
	}
	return { group, meta: group.$extensions?.[EXT] ?? {} };
}

const pascal = (s) => s.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const constant = (s) => s.replace(/-/g, '_').toUpperCase();

/** One `as const` array, wrapped the way Biome formats it past 100 columns. */
function constArray(name, values) {
	const inline = `export const ${name} = [${values.map((v) => JSON.stringify(v)).join(', ')}] as const;`;
	if (inline.length <= 100) return inline;
	return `export const ${name} = [\n${values.map((v) => `\t${JSON.stringify(v)},`).join('\n')}\n] as const;`;
}

/** The kind's generated TypeScript: its variant, size and tone unions, each part's tones, and defaults. */
export function kindTypes(kind, group, meta) {
	const K = constant(kind);
	const P = pascal(kind);
	const lines = [
		`/* AUTO-GENERATED by scripts/build/styledictionary/build.mjs from ${kind}.tokens.json — DO NOT EDIT */`,
		'',
	];
	for (const [section, label] of [
		['variant', 'Variant'],
		['size', 'Size'],
		['tone', 'Tone'],
	]) {
		const values = keys(group[section]);
		if (values.length === 0) continue;
		lines.push(constArray(`${K}_${constant(section)}S`, values));
		lines.push(`export type ${P}${label} = (typeof ${K}_${constant(section)}S)[number];`, '');
	}
	for (const slot of keys(group.part)) {
		const tones = keys(group.part[slot]?.tone);
		if (tones.length === 0) continue;
		const name = `${K}_${constant(slot)}_TONES`;
		lines.push(constArray(name, tones));
		lines.push(`export type ${P}${pascal(slot)}Tone = (typeof ${name})[number];`, '');
	}
	const defaults = meta.defaults ?? {};
	const entries = Object.entries(defaults).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
	lines.push(`export const ${K}_DEFAULTS = { ${entries.join(', ')} } as const;`, '');
	return lines.join('\n');
}
