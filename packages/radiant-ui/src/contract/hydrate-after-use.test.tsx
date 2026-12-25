import '@ecopages/radiant/client/install-hydrator';
import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import '@/components/ui/conversation/conversation.css';
import { composerView, views } from './hydrate-after-use.fixture';

/** Server markup written by `hydrate-after-use.ssr.test.tsx`. */
const fixtures = import.meta.glob<string>('./__snapshots__/hydrate-after-use/*.html', {
	query: '?raw',
	import: 'default',
	eager: true,
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** An element of the kit works once it is defined, which can be before the view of the app around it hydrates. */
describe('what an element wrote before the view around it hydrates', () => {
	afterEach(() => document.body.replaceChildren());

	async function serve(name: keyof typeof views) {
		const container = document.createElement('div');
		document.body.append(container);
		container.innerHTML = fixtures[`./__snapshots__/hydrate-after-use/${name}.html`];
		await settle();
		return {
			container,
			find: <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!,
			async hydrate() {
				const root = createRoot(container);
				root.hydrate(views[name]());
				await settle();
				return root;
			},
		};
	}

	function choose(input: HTMLInputElement, ...names: string[]): void {
		const chosen = new DataTransfer();
		for (const name of names) chosen.items.add(new File(['x'], name));
		input.files = chosen.files;
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new Event('change', { bubbles: true }));
	}

	it.each(['composer', 'file-upload'] as const)('stays in the %s: the files and the refusal', async (name) => {
		const { container, find, hydrate } = await serve(name);
		const input = find<HTMLInputElement>('input[type="file"]');
		choose(input, 'one.txt', 'two.txt', 'three.txt');
		await settle();
		const rows = [...container.querySelectorAll('[data-file]')];
		expect(rows).toHaveLength(2);
		const refusal = find('[data-ref="message"]').textContent;
		expect(refusal).toContain('three.txt');

		await hydrate();

		expect(find('input[type="file"]')).toBe(input);
		expect(input.files).toHaveLength(2);
		expect([...container.querySelectorAll('[data-file]')]).toEqual(rows);
		expect(find('[data-ref="message"]').textContent).toBe(refusal);

		find('[data-file-remove]').click();
		await settle();
		expect(container.querySelectorAll('[data-file]')).toHaveLength(1);
	});

	it.each(['composer', 'file-upload'] as const)(
		'leaves the %s working when nothing was chosen before, and takes a file after',
		async (name) => {
			const { container, find, hydrate } = await serve(name);
			const input = find<HTMLInputElement>('input[type="file"]');

			const root = await hydrate();

			expect(find('input[type="file"]')).toBe(input);
			expect(container.querySelectorAll('[data-file]')).toHaveLength(0);

			choose(input, 'late.txt');
			await settle();
			root.render(views[name]());
			await settle();

			const rows = [...container.querySelectorAll('[data-file]')];
			expect(rows).toHaveLength(1);
			expect(rows[0].textContent).toContain('late.txt');
		},
	);

	it('stays in the composer: why the message is not sent', async () => {
		const { find, hydrate } = await serve('composer');
		find<HTMLElementTagNameMap['rui-attachment-list']>('rui-attachment-list').upload = () => new Promise(() => {});
		choose(find('input[type="file"]'), 'one.txt');
		await settle();
		find<HTMLFormElement>('form').requestSubmit();
		const line = find('[data-ref="error"]');
		const reason = line.textContent;
		expect(reason).not.toBe('');

		await hydrate();

		expect(find('[data-ref="error"]')).toBe(line);
		expect(line.textContent).toBe(reason);
	});

	it.each(['conversation', 'conversation-parts', 'conversation-without-jump'] as const)(
		'stays in the %s: scroll and focus',
		async (name) => {
			const { find, hydrate } = await serve(name);
			const element = find('rui-conversation');
			const scroller = find('[data-ref="scroller"]');
			const field = find<HTMLInputElement>('input[name="note"]');
			field.value = 'typed';
			field.focus({ preventScroll: true });
			scroller.scrollTop = 40;
			await settle();
			const top = scroller.scrollTop;
			expect(top).toBe(40);

			await hydrate();

			expect(find('rui-conversation')).toBe(element);
			expect(find('[data-ref="scroller"]').scrollTop).toBe(top);
			expect(find('input[name="note"]')).toBe(field);
			expect(document.activeElement).toBe(field);
		},
	);

	/** Hydration finds the authored children of an element by tag, so a node of the same tag beside them is ambiguous. */
	it.each(Object.keys(views) as (keyof typeof views)[])('has other tags than the children: %s', async (name) => {
		const { container } = await serve(name);
		const template = document.createElement('template');
		template.innerHTML = fixtures[`./__snapshots__/hydrate-after-use/${name}.html`];
		const hosts = (root: ParentNode) =>
			[...root.querySelectorAll('*')].filter(({ localName }) => localName.includes('-'));
		const authored = hosts(template.content);
		const live = hosts(container);
		expect(live.map(({ localName }) => localName)).toEqual(authored.map(({ localName }) => localName));
		for (const [index, host] of live.entries()) {
			const tags = [...authored[index].children].map(({ localName }) => localName);
			const added = [...host.children].slice(tags.length).map(({ localName }) => localName);
			expect(added.filter((tag) => tags.includes(tag))).toEqual([]);
		}
	});

	it('follows the app: the error of a composer', async () => {
		const { find, hydrate } = await serve('composer-error');
		const line = find('[data-ref="error"]');
		expect(line.textContent).toBe('Offline.');
		const root = await hydrate();
		expect(line.textContent).toBe('Offline.');

		for (const error of ['Too long.', '', 'Offline.', '']) {
			root.render(composerView({ status: error ? 'error' : 'ready', error }));
			await settle();
			expect(line.textContent).toBe(error);
			expect(find('[data-ref="error"]')).toBe(line);
		}
	});
});
