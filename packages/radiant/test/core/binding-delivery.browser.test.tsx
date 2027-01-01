import { afterEach, describe, expect, test } from 'vitest';
import { RadiantElement } from '../../src/core/radiant-element';
import { customElement } from '../../src/decorators/custom-element';
import { onUpdated } from '../../src/decorators/on-updated';
import { state } from '../../src/decorators/state';

let tag = 0;
const nextTag = () => `binding-delivery-${++tag}`;

afterEach(() => {
	document.body.innerHTML = '';
});

type Seen = { updated: (string | undefined)[]; onUpdated: (string | undefined)[] };

function defineCounter(seen?: Seen) {
	const tagName = nextTag();

	@customElement(tagName)
	class Counter extends RadiantElement<{ count: number; other: number }> {
		@state count = 0;
		@state other = 0;

		override render() {
			return <output>{this.$.count}</output>;
		}

		@onUpdated('other')
		recordOther() {
			seen?.onUpdated.push(this.querySelector('output')?.textContent ?? undefined);
		}

		override updated() {
			seen?.updated.push(this.querySelector('output')?.textContent ?? undefined);
		}
	}

	return Counter;
}

async function mount<T extends RadiantElement>(Host: new () => T): Promise<T> {
	const host = document.body.appendChild(new Host());
	await host.updateComplete;
	return host;
}

function countMutations(target: Node): () => number {
	let mutations = 0;
	const observer = new MutationObserver((records) => {
		mutations += records.length;
	});
	observer.observe(target, { characterData: true, childList: true, subtree: true });

	return () => {
		mutations += observer.takeRecords().length;
		observer.disconnect();
		return mutations;
	};
}

describe('$ bindings deliver in the update cycle', () => {
	test('a write reaches the DOM by updateComplete, not when the setter returns', async () => {
		const host = await mount(defineCounter());
		const output = host.querySelector('output')!;

		host.count = 1;
		expect(output.textContent).toBe('0');

		await host.updateComplete;
		expect(output.textContent).toBe('1');
	});

	test('a burst of writes updates the DOM once, with the last value', async () => {
		const host = await mount(defineCounter());
		const mutations = countMutations(host);

		for (let value = 1; value <= 1000; value += 1) host.count = value;
		await host.updateComplete;

		expect(host.querySelector('output')?.textContent).toBe('1000');
		expect(mutations()).toBe(1);
	});

	test('@onUpdated callbacks and updated() see the DOM the bindings wrote', async () => {
		const seen: Seen = { updated: [], onUpdated: [] };
		const host = await mount(defineCounter(seen));

		host.count = 7;
		host.other = 1;
		await host.updateComplete;

		expect(seen.onUpdated.at(-1)).toBe('7');
		expect(seen.updated.at(-1)).toBe('7');
	});

	test('a write back to the first value in the same turn leaves the DOM as it was', async () => {
		const host = await mount(defineCounter());
		const mutations = countMutations(host);

		host.count = 5;
		host.count = 0;
		await host.updateComplete;

		expect(host.querySelector('output')?.textContent).toBe('0');
		expect(mutations()).toBe(0);
	});
});
