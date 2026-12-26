import type { JsxRenderable } from '@ecopages/jsx';
import { isTemplateResultLike } from '@ecopages/jsx/jsx-runtime';

const KNOB_PART = Symbol('rui-knob-part');

export type RuiKnobControlProps = {
	class?: string;
	/** Draws a line from the center towards the value. */
	indicator?: boolean;
	/** Draws a disc inside the ring. */
	disc?: boolean;
	/** Shown in the middle of the ring, such as a `RuiKnobValue`. */
	children?: unknown;
};

export type RuiKnobValueProps = {
	class?: string;
};

export type RuiKnobLabelProps = {
	class?: string;
	/** Instead of the `label` of the knob, such as an icon. It is not read: `label` stays the accessible name. */
	children?: JsxRenderable;
};

export type KnobPart =
	| { [KNOB_PART]: 'control'; props: RuiKnobControlProps }
	| { [KNOB_PART]: 'label'; props: RuiKnobLabelProps }
	| { [KNOB_PART]: 'value'; props: RuiKnobValueProps };

export function isKnobPart(child: unknown): child is KnobPart {
	return typeof child === 'object' && child !== null && KNOB_PART in child;
}

export function hasKnobPart(child: unknown): boolean {
	if (Array.isArray(child)) return child.some(hasKnobPart);
	return isKnobPart(child) || (isTemplateResultLike(child) && child.values.some(hasKnobPart));
}

/** `child` with every part in it, however deep in elements and lists, replaced by what `render` gives for it. */
export function replaceKnobParts(child: unknown, render: (part: KnobPart) => unknown): unknown {
	if (isKnobPart(child)) return render(child);
	if (Array.isArray(child)) return child.map((entry) => replaceKnobParts(entry, render));
	if (!isTemplateResultLike(child)) return child;
	return { ...child, values: child.values.map((value) => replaceKnobParts(value, render)) };
}

export function knobPartName(part: KnobPart): KnobPart[typeof KNOB_PART] {
	return part[KNOB_PART];
}

/**
 * @remarks
 * A part cannot know the value of its knob, which is built after it. It hands its props to `RuiKnob`, which puts the
 * markup in its place, so server output is complete. Elements, fragments and lists around it are looked through;
 * a component that renders its children later is not.
 */
function part(name: KnobPart[typeof KNOB_PART], props: object): JsxRenderable {
	return { [KNOB_PART]: name, props } as unknown as JsxRenderable;
}

/** The ring and its button, where a `RuiKnob` with children shows them. */
export function RuiKnobControl(props: RuiKnobControlProps) {
	return part('control', props);
}

/** The visible label, where a `RuiKnob` with children shows it. */
export function RuiKnobLabel(props: RuiKnobLabelProps) {
	return part('label', props);
}

/** The value readout, where a `RuiKnob` with children shows it; in the ring as a child of `RuiKnobControl`. */
export function RuiKnobValue(props: RuiKnobValueProps = {}) {
	return part('value', props);
}
