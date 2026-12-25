import { createServerRenderId } from '../core/radiant-element-ssr-registry';

/**
 * An id no other element has, for a part that a host points at with `for` or an `aria-*` attribute.
 *
 * @remarks In a server render it is the `idPrefix` of the render and the place of the call in it, so the same render
 * gives the same ids each time. In the browser, and outside a render, it is random: hosts upgrade there in any order,
 * among markup of several renders. Either starts with a letter, so it works in a selector as it is.
 *
 * A host that hydrates therefore creates another id than the one in its markup. Keep the id in a field and bind the
 * part's `id` and every reference to it in `render()`: hydration writes them all. For a part that keeps an id it already has,
 * read the id back from the part before you write a reference.
 *
 * @example
 * ```tsx
 * class PlanField extends RadiantElement {
 *   private readonly inputId = createRenderId();
 *
 *   override render() {
 *     return <p><label for={this.inputId}>Plan</label><input id={this.inputId} /></p>;
 *   }
 * }
 * ```
 */
export function createRenderId(): string {
	return createServerRenderId() ?? `r${randomHex()}`;
}

/** @remarks An HTTP origin has no `crypto.randomUUID`. */
function randomHex(): string {
	return typeof crypto.randomUUID === 'function'
		? crypto.randomUUID().replace(/-/g, '')
		: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
