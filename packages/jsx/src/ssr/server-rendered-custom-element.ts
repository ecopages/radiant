import { createJsxElement, createMarkupNodeLike } from '../factory/jsx-factory.ts';
import { forEachNormalizedAttribute, resolveAttributeText } from '../factory/attribute-normalize.ts';
import {
	shouldUseAttributeBindingByDefaultForElement,
	shouldUseBooleanAttributeBinding,
} from '../factory/binding-defaults.ts';
import { isCustomElementSubtreeRoot } from '../hydration/hydration-subtree-policy.ts';
import { resolveReactiveSnapshot } from '../types/renderable-guards.ts';
import { renderJsxRenderableToString } from './serialize-plain.ts';
import { serializeAsyncContent, serializeView } from './async-content.ts';
import { serializeRenderable, type SerializeRenderableOptions } from './serialize-renderable.ts';
import { getActiveSsrRenderContext } from './ssr-render-scope.ts';
import { RADIANT_MARKUP_NODE_SYMBOL } from '../types/index.ts';
import type {
	JsxNodeLike,
	JsxPropsWithChildren,
	JsxRenderable,
	ServerRenderableCustomElement,
} from '../types/index.ts';

type ForeignContent = SerializeRenderableOptions['foreignContent'];

/** @param foreignContent The foreign namespace the element sits in; its light DOM and view serialize in it. */
export function createServerRenderedCustomElement<Props extends object>(
	type: string,
	props: Props,
	foreignContent?: ForeignContent,
): JsxNodeLike | undefined {
	if (!shouldServerRenderCustomElement(type)) {
		return undefined;
	}

	const registry = (
		globalThis as typeof globalThis & {
			customElements?: {
				get(name: string): CustomElementConstructor | undefined;
			};
		}
	).customElements;
	const constructor = registry?.get(type);

	if (!constructor) {
		return undefined;
	}

	const {
		children,
		key: _key,
		ref: _ref,
		...rawAttributes
	} = props as JsxPropsWithChildren & Record<string, unknown>;

	return {
		[RADIANT_MARKUP_NODE_SYMBOL]: true,
		nodeType: 1,
		get outerHTML() {
			const resolvedRender = resolveServerRenderedCustomElementRender(
				constructor,
				type,
				rawAttributes,
				children,
				foreignContent,
			);

			return resolvedRender
				? serializeView(resolvedRender, { mode: 'plain' })
				: renderFallbackCustomElementMarkup(type, rawAttributes, children, foreignContent);
		},
	};
}

function renderFallbackCustomElementMarkup(
	tagName: string,
	attributes: Record<string, unknown>,
	children: JsxRenderable | undefined,
	foreignContent: ForeignContent,
): string {
	return serializeRenderable(
		createJsxElement(
			tagName,
			{ ...attributes, children } as JsxPropsWithChildren & Record<string, unknown>,
			'multiple',
			true,
		),
		{ mode: 'plain', foreignContent, serializeAsyncContent },
	);
}

function resolveServerRenderedCustomElementRender(
	constructor: CustomElementConstructor,
	tagName: string,
	attributes: Record<string, unknown>,
	children: JsxRenderable | undefined,
	foreignContent: ForeignContent,
): JsxRenderable | undefined {
	const instance = new constructor();
	const ssr = getActiveSsrRenderContext();
	let childrenApplied = false;
	const applyChildren = () => {
		if (childrenApplied) return;
		childrenApplied = true;
		applyServerCustomElementChildren(instance, children, foreignContent);
	};

	applyServerCustomElementAttributes(instance, attributes);

	if (!ssr?.customElementRenderHookOwnsChildren) {
		applyChildren();
	}

	const hookRender = ssr?.customElementRenderHook?.({
		applyChildren,
		children,
		constructor,
		foreignContent,
		hydrate: ssr?.hydrate === true,
		instance,
		props: attributes,
		tagName,
	});

	if (hookRender) {
		return hookRender;
	}

	applyChildren();

	if (!isServerRenderableCustomElement(instance)) {
		return undefined;
	}

	const hydrateActive = ssr?.hydrate === true;
	return createMarkupNodeLike(
		instance.renderHostToString({
			hydrate: hydrateActive,
			mode: hydrateActive ? 'hydrate' : 'plain',
			foreignContent,
		}),
	);
}

function shouldServerRenderCustomElement(type: string): boolean {
	return isCustomElementSubtreeRoot(type);
}

function isServerRenderableCustomElement(value: unknown): value is ServerRenderableCustomElement {
	return typeof value === 'object' && value !== null && 'renderHostToString' in value;
}

function applyServerCustomElementAttributes(element: HTMLElement, attributes: Record<string, unknown>): void {
	const assignableElement = element as HTMLElement & Record<string, unknown>;

	forEachNormalizedAttribute(attributes, (name, value) =>
		applyServerCustomElementAttribute(assignableElement, name, value),
	);
}

function applyServerCustomElementAttribute(
	element: HTMLElement & Record<string, unknown>,
	name: string,
	value: unknown,
): void {
	const normalizedName = name.startsWith('attr:') || name.startsWith('bool:') ? name.slice(5) : name;
	const resolvedValue = resolveReactiveSnapshot(value);

	if (isServerCustomElementEventBinding(name)) {
		return;
	}

	if (name.startsWith('bool:')) {
		syncServerCustomElementProperty(
			element,
			normalizedName,
			resolveAttributeText(normalizedName, resolvedValue, true) !== undefined,
		);
		applyServerBooleanAttribute(element, normalizedName, resolvedValue);
		return;
	}

	if (name.startsWith('prop:')) {
		element[name.slice(5)] = resolvedValue;
		return;
	}

	if (!shouldUseServerCustomElementAttributeBinding(name, normalizedName)) {
		element[normalizedName] = resolvedValue;
		return;
	}

	if (typeof resolvedValue === 'boolean' && shouldUseBooleanAttributeBinding(normalizedName)) {
		syncServerCustomElementProperty(element, normalizedName, resolvedValue);
		applyServerBooleanAttribute(element, normalizedName, resolvedValue);
		return;
	}

	const text = resolveAttributeText(normalizedName, resolvedValue);
	if (text === undefined) {
		element.removeAttribute?.(normalizedName);
		return;
	}

	syncServerCustomElementProperty(element, normalizedName, resolvedValue);
	element.setAttribute?.(normalizedName, text);
}

function isServerCustomElementEventBinding(name: string): boolean {
	return name.startsWith('on:') || name.startsWith('on-native:');
}

function shouldUseServerCustomElementAttributeBinding(name: string, normalizedName: string): boolean {
	return name.startsWith('attr:') || shouldUseAttributeBindingByDefaultForElement('custom-element', normalizedName);
}

function applyServerBooleanAttribute(element: HTMLElement, name: string, value: unknown): void {
	const text = resolveAttributeText(name, value, true);
	if (text === undefined) {
		element.removeAttribute?.(name);
	} else {
		element.setAttribute?.(name, text);
	}
}

function applyServerCustomElementChildren(
	element: HTMLElement,
	children: JsxRenderable | undefined,
	foreignContent: ForeignContent,
): void {
	if (children === undefined || !('children' in element || 'innerHTML' in element)) {
		return;
	}

	const serializedChildren =
		getActiveSsrRenderContext()?.renderChild?.(children, foreignContent) ?? renderJsxRenderableToString(children);

	if (canAssignServerCustomElementProperty(element, 'children')) {
		Reflect.set(element, 'children', serializedChildren);
	}

	if (canAssignServerCustomElementProperty(element, 'innerHTML')) {
		Reflect.set(element, 'innerHTML', serializedChildren);
	}
}

function canAssignServerCustomElementProperty(element: HTMLElement, propertyName: string): boolean {
	let current: object | null = element as object;

	while (current) {
		const descriptor = Object.getOwnPropertyDescriptor(current, propertyName);

		if (descriptor) {
			return descriptor.writable === true || typeof descriptor.set === 'function';
		}

		current = Object.getPrototypeOf(current);
	}

	return false;
}

function syncServerCustomElementProperty(
	element: HTMLElement & Record<string, unknown>,
	propertyName: string,
	value: unknown,
): void {
	if (!canAssignServerCustomElementProperty(element, propertyName)) {
		return;
	}

	Reflect.set(element, propertyName, value);
}
