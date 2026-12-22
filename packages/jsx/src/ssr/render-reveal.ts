import { escapeAttribute } from './html-escape.ts';

/**
 * Moves the content in `template[data-for]` between the two markers of its `Loading` element.
 *
 * @remarks Sent to the browser as source, so it uses nothing from this module. A custom element's children that its
 * view does not place are kept in a `template`, whose content a document lookup does not reach, so those are searched
 * when the document has no marker.
 */
const REVEAL_SOURCE = `function(i){var t=document.querySelector('template[data-for="'+CSS.escape(i)+'"]'),f=function(r){var s=r.getElementById(i);if(!s)for(var a of r.querySelectorAll("template"))if(s=f(a.content))break;return s},s=f(document);if(s){while(s.nextSibling.id!=="/"+i)s.nextSibling.remove();s.nextSibling.replaceWith(t.content);s.remove()}t.remove();document.currentScript.remove()}`;

/**
 * Returns the markup to send around one chunk's `html`, which moves it into place.
 *
 * @param id The chunk's id.
 * @param options `nonce` is written on the inline script, for a Content Security Policy.
 *
 * @remarks Send `before`, the HTML and `after` together, with nothing between them.
 */
export function renderReveal(id: string, options: { nonce?: string } = {}): { before: string; after: string } {
	const nonce = options.nonce === undefined ? '' : ` nonce="${escapeAttribute(options.nonce)}"`;
	const argument = JSON.stringify(id).replaceAll('<', '\\u003c');

	return {
		before: `<template data-for="${escapeAttribute(id)}">`,
		after: `</template><script${nonce}>(self.$jsxReveal||=${REVEAL_SOURCE})(${argument})</script>`,
	};
}
