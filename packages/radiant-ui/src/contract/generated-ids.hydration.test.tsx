import '@ecopages/radiant/client/install-hydrator';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderedAt } from './generated-ids.fixture';

/** Server markup written by `generated-ids.ssr.test.tsx`, of the parts that write ids into it. */
const fixtures = import.meta.glob<string>('./__snapshots__/generated-ids.hydration/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});

const ID_REFERENCES = ['for', 'form', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-activedescendant'];

async function settled(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

/** Each reference to an id below `root`: the attribute, and the tag and text of what it points at. */
function references(root: Element | Document): string[] {
	return ID_REFERENCES.flatMap((name) =>
		Array.from(root.querySelectorAll(`[${name}]`)).flatMap((element) =>
			(element.getAttribute(name) ?? '').split(' ').map((id) => {
				const target = root.querySelector(`[id="${id}"]`);
				return `${element.localName} ${name} ${target ? `${target.localName} ${target.textContent}` : 'MISSING'}`;
			}),
		),
	).sort();
}

describe('server markup with generated ids', () => {
	beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: renderedAt }));
	afterEach(() => {
		vi.useRealTimers();
		document.body.innerHTML = '';
	});

	it.each(Object.entries(fixtures))(
		'has unique ids and whole references with %s in the page twice',
		async (_, html) => {
			const served = references(new DOMParser().parseFromString(html, 'text/html'));

			document.body.innerHTML = `<section>${html}</section>`;
			await settled();
			document.body.insertAdjacentHTML('beforeend', `<section>${html}</section>`);
			await settled();

			const ids = Array.from(document.querySelectorAll('[id]'), (element) => element.id);
			expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
			const [first, second] = Array.from(document.querySelectorAll('section'), references);
			expect(first).toEqual(expect.arrayContaining(served));
			expect(first.filter((reference) => reference.endsWith('MISSING'))).toEqual([]);
			expect(second).toEqual(first);
		},
	);
});
