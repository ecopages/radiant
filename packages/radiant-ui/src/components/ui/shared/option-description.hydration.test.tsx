import '@ecopages/radiant/client/install-hydrator';
import { afterEach, describe, expect, it } from 'vitest';
import { describedViews } from './option-description.fixture';

/** Real SSR output written by `option-description.ssr.test.tsx`. */
const fixtures = import.meta.glob<string>('./__snapshots__/option-description.hydration/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});

async function settled(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

function links(root: ParentNode): string[][] {
	return Array.from(root.querySelectorAll('[data-option-description]'), (description) => [
		description.id,
		root.querySelector(`[aria-describedby="${description.id}"]`)?.getAttribute('aria-describedby') ?? '',
	]);
}

describe('option descriptions hydrating server markup', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each(Object.keys(describedViews))('keeps the ids and links of a %s', async (name) => {
		const html = fixtures[`./__snapshots__/option-description.hydration/${name}.html`];
		if (!html) throw new Error(`Missing SSR fixture "${name}". Run the ssr project to write it.`);
		const served = links(new DOMParser().parseFromString(html, 'text/html'));
		expect(served).toHaveLength(2);

		document.body.innerHTML = html;
		await settled();

		expect(links(document.body)).toEqual(served);
		expect(document.body.querySelectorAll('[aria-describedby]')).toHaveLength(2);
	});
});
