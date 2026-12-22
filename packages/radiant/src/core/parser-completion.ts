/**
 * Resolves once the HTML parser has finished `element`, or returns `undefined` when it already has.
 *
 * @remarks The parser connects an element whose tag is already defined at its start tag, and runs microtasks before it
 * adds the children. It has finished the element once it adds a node after it or after one of its ancestors, or once
 * the document stops loading. An element that a script appends at the end of a page that is still loading looks
 * the same, so it also waits for the next node.
 */
export function whenParsed(element: Element): Promise<void> | undefined {
	const page = element.ownerDocument;
	const isParsed = (): boolean => page.readyState !== 'loading' || hasFollowingNode(element);

	if (isParsed()) {
		return undefined;
	}

	return new Promise((resolve) => {
		const check = (): void => {
			if (!isParsed()) return;
			observer.disconnect();
			page.removeEventListener('readystatechange', check);
			resolve();
		};
		const observer = new MutationObserver(check);
		observer.observe(page, { childList: true, subtree: true });
		page.addEventListener('readystatechange', check);
	});
}

function hasFollowingNode(element: Element): boolean {
	for (let node: Node | null = element; node; node = node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null) {
		if (node.nextSibling) return true;
	}

	return false;
}
