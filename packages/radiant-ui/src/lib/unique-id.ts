import { createRenderId } from '@ecopages/radiant/helpers/create-render-id';
import { isServer } from '@ecopages/radiant/is-server';

/**
 * CSS identifier: starts with a letter so `#id` and `querySelector` stay valid.
 *
 * @remarks HTML5 allows a leading digit; CSS and Stimulus do not.
 */
const CSS_SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]*$/;

/**
 * Whether `value` is safe as a CSS id selector (`#value`) without escaping.
 *
 * @example
 * ```ts
 * isCssSafeId('menu-1'); // true
 * isCssSafeId('1menu'); // false
 * ```
 */
export function isCssSafeId(value: string): boolean {
	return CSS_SAFE_ID.test(value);
}

function cssSafePrefix(prefix: string): string {
	const trimmed = prefix.trim();
	if (isCssSafeId(trimmed)) {
		return trimmed;
	}

	const prefixed = `rui-${trimmed}`;
	if (trimmed && isCssSafeId(prefixed)) {
		return prefixed;
	}

	return 'rui';
}

/** The token of an id: random, or the place of the element in a server render (see `createRenderId`). */
const TOKEN = '(?:[0-9a-f]{32}|[A-Za-z0-9_-]+_ssr\\d+(?:-\\d+)*)';
const SERVER_TOKEN = /_ssr\d+(?:-|$)/;

/**
 * Mint a document-unique, CSS-safe id: `${prefix}-${token}`.
 *
 * @remarks In a server render the token is the `idPrefix` of the render and the place of the element in it, so the same
 * render writes the same ids each time. Elsewhere it is random, from `crypto.randomUUID()` in secure contexts and random
 * bytes on HTTP: hosts upgrade in any order in the browser, among content of other renders.
 * Prefix so the id never starts with a digit.
 *
 * @example
 * ```ts
 * uniqueId('menu'); // 'menu-' followed by 32 hex characters
 * ```
 */
export function uniqueId(prefix: string): string {
	return `${cssSafePrefix(prefix)}-${createRenderId() ?? randomToken()}`;
}

function randomToken(): string {
	return typeof crypto.randomUUID === 'function'
		? crypto.randomUUID().replace(/-/g, '')
		: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Matches the ids {@link uniqueId} mints for `prefix`, followed by `suffix`, a regular expression source. */
export function uniqueIdPattern(prefix: string, suffix = ''): RegExp {
	return new RegExp(`^${prefix}-${TOKEN}${suffix}$`);
}

/**
 * Whether `element` has to be given an id: it has none, or it has one of a server render that another element of the
 * page has too.
 *
 * @remarks Server renders repeat their ids, so markup fetched twice, or added to a page that kept elements of the last
 * one, can bring an id that is taken. The element that syncs first gets a new one, and the other keeps its own.
 */
export function needsUniqueId(element: Element): boolean {
	const id = element.getAttribute('id');
	if (!id) return true;
	if (isServer || !SERVER_TOKEN.test(id) || !isCssSafeId(id)) return false;
	return (element.getRootNode() as Document | ShadowRoot | Element).querySelectorAll(`#${id}`).length > 1;
}
