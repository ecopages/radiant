import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModalController } from './modal-controller';

const byId = (id: string) => document.getElementById(id) as HTMLElement;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const pressEscape = () =>
	(document.activeElement ?? document.body).dispatchEvent(
		new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
	);

describe('ModalController', () => {
	const modals: ModalController[] = [];

	function modal(id: string, onEscape = vi.fn()) {
		const controller = new ModalController({ getSurface: () => byId(id), onEscape });
		modals.push(controller);
		return { controller, onEscape };
	}

	beforeEach(() => {
		document.body.innerHTML = `
			<main id="page">
				<button id="trigger">Open</button>
				<div id="first"><button id="first-button">First</button><div id="inner"><button id="inner-button">Inner</button></div></div>
				<p id="authored" inert>Off</p>
			</main>
			<aside id="aside"><a id="link" href="#x">Link</a><div id="live" aria-live="polite"></div></aside>
			<div id="second"><button id="second-button">Second</button></div>`;
		byId('trigger').focus();
	});

	afterEach(() => {
		modals.splice(0).forEach((controller) => controller.destroy());
		document.body.innerHTML = '';
	});

	it('holds the page while open and gives it back with focus on close', async () => {
		const { controller } = modal('first');
		controller.attach();
		await settle();

		expect(document.activeElement).toBe(byId('first-button'));
		expect(byId('trigger').inert).toBe(true);
		expect(byId('second').inert).toBe(true);
		expect(document.documentElement.style.overflow).toBe('hidden');

		controller.destroy();
		expect(document.activeElement).toBe(byId('trigger'));
		expect(document.querySelectorAll('[inert]')).toHaveLength(1);
		expect(byId('authored').inert).toBe(true);
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('leaves live regions active and turns off what surrounds them', () => {
		modal('first').controller.attach();

		expect(byId('live').closest('[inert]')).toBeNull();
		expect(byId('link').inert).toBe(true);
	});

	it('leaves a marked element active, with what is added to it later', () => {
		byId('aside').setAttribute('data-modal-keep', '');
		modal('first').controller.attach();
		const added = byId('aside').appendChild(document.createElement('button'));

		expect(added.closest('[inert]')).toBeNull();
		expect(byId('link').inert).toBe(false);
	});

	it('leaves the rest of the wrapper active when the surface sits in one', () => {
		const controller = new ModalController({
			getSurface: () => byId('inner'),
			getRoot: () => byId('first'),
			onEscape: vi.fn(),
		});
		modals.push(controller);
		controller.attach();

		expect(byId('first-button').inert).toBe(false);
		expect(byId('trigger').inert).toBe(true);
	});

	it('keeps a modal usable when it opens outside the one below it', async () => {
		modal('first').controller.attach();
		await settle();
		const upper = modal('second');
		upper.controller.attach();
		await settle();

		expect(document.activeElement).toBe(byId('second-button'));
		expect(byId('first').closest('[inert]')).not.toBeNull();

		upper.controller.destroy();
		expect(byId('first').closest('[inert]')).toBeNull();
		expect(byId('second').inert).toBe(true);
		expect(document.activeElement).toBe(byId('first-button'));
	});

	it('keeps the page held and focus in place when the lower modal closes first', async () => {
		const lower = modal('first');
		lower.controller.attach();
		await settle();
		const upper = modal('second');
		upper.controller.attach();
		await settle();

		lower.controller.destroy();
		expect(document.activeElement).toBe(byId('second-button'));
		expect(byId('page').inert).toBe(true);
		expect(document.documentElement.style.overflow).toBe('hidden');

		upper.controller.destroy();
		expect(byId('page').inert).toBe(false);
		expect(document.documentElement.style.overflow).toBe('');
	});

	it('changes nothing when attached twice', () => {
		const { controller } = modal('first');
		controller.attach();
		controller.attach();
		controller.destroy();

		expect(document.querySelectorAll('[inert]')).toHaveLength(1);
		expect(document.documentElement.style.overflow).toBe('');
	});

	it.each(['hidden', 'inert'])(
		'gives the page back while its place is %s, and holds it again after',
		async (state) => {
			modal('first').controller.attach();
			await settle();
			byId('page').toggleAttribute(state, true);
			await settle();
			expect(byId('second').inert).toBe(false);
			expect(document.documentElement.style.overflow).toBe('');

			byId('page').toggleAttribute(state, false);
			await settle();
			expect(byId('second').inert).toBe(true);
			expect(document.activeElement).toBe(byId('first-button'));
		},
	);

	it('turns off the links in a live region, which stays active', () => {
		byId('live').innerHTML = '<a id="news" href="#n">News</a>';
		modal('first').controller.attach();

		expect(byId('live').closest('[inert]')).toBeNull();
		expect(byId('news').inert).toBe(true);
	});

	it('leaves the first focus to the modal on top when the one around it attaches last', async () => {
		byId('inner').insertAdjacentHTML('beforeend', '<button id="preferred">Go</button>');
		const inner = new ModalController({
			getSurface: () => byId('inner'),
			getFocusable: () => [byId('preferred')],
			onEscape: vi.fn(),
		});
		modals.push(inner);
		inner.attach();
		modal('first').controller.attach();
		await settle();

		expect(document.activeElement).toBe(byId('preferred'));
	});

	it('does not inherit the level of a modal around it that closed', async () => {
		const level = (id: string) => getComputedStyle(byId(id)).getPropertyValue('--rui-modal-level');
		const lower = modal('second').controller;
		lower.attach();
		await settle();
		const outer = modal('first').controller;
		outer.attach();
		expect(level('first')).toBe('1');
		outer.destroy();
		lower.destroy();
		modal('inner').controller.attach();

		expect(level('inner')).toBe('0');
	});

	it('gives the page back after opening twice in one task', () => {
		const { controller } = modal('first');
		controller.attach();
		controller.destroy();
		controller.attach();
		controller.destroy();

		expect(document.querySelectorAll('[inert]')).toHaveLength(1);
	});

	it('turns off a silent live region', () => {
		byId('live').setAttribute('aria-live', 'off');
		modal('first').controller.attach();

		expect(byId('aside').inert).toBe(true);
	});

	it('returns focus past a lower modal that closed first', async () => {
		const lower = modal('first');
		lower.controller.attach();
		await settle();
		const upper = modal('second');
		upper.controller.attach();
		await settle();
		lower.controller.destroy();
		byId('first').hidden = true;
		upper.controller.destroy();

		expect(document.activeElement).toBe(byId('trigger'));
	});

	it('keeps a popup usable after a modal above its own closes', async () => {
		modal('first').controller.attach();
		await settle();
		const popup = document.body.appendChild(document.createElement('div'));
		const upper = modal('second');
		upper.controller.attach();
		expect(popup.inert).toBe(true);
		upper.controller.destroy();

		expect(popup.inert).toBe(false);
	});

	it.each(['hidden', 'inert'])(
		'holds nothing from inside a place that became %s, until it opens again',
		async (how) => {
			const outer = modal('first');
			const inner = modal('inner');
			outer.controller.attach();
			await settle();
			inner.controller.attach();
			await settle();
			byId('first').toggleAttribute(how, true);
			outer.controller.destroy();

			expect(byId('second').inert).toBe(false);
			expect(document.documentElement.style.overflow).toBe('');
			expect(document.activeElement).toBe(byId('trigger'));

			byId('first').toggleAttribute(how, false);
			outer.controller.attach();
			await settle();
			expect(document.activeElement).toBe(byId('inner-button'));
			expect(byId('first-button').inert).toBe(true);
			pressEscape();
			expect(inner.onEscape).toHaveBeenCalledOnce();
			expect(outer.onEscape).not.toHaveBeenCalled();
		},
	);

	it('moves focus into the modal left open when two opened together', async () => {
		modal('first').controller.attach();
		const upper = modal('second');
		upper.controller.attach();
		await settle();
		upper.controller.destroy();

		expect(document.activeElement).toBe(byId('first-button'));
	});

	it('takes focus back from a nested modal that closes but is still on screen', async () => {
		modal('first').controller.attach();
		const nested = modal('inner');
		nested.controller.attach();
		await settle();
		expect(document.activeElement).toBe(byId('inner-button'));
		nested.controller.destroy();

		expect(document.activeElement).toBe(byId('first-button'));
	});

	it('raises the modal around the one on top above its siblings, and lowers it again', async () => {
		const level = (id: string) => Number(byId(id).style.getPropertyValue('--rui-modal-level'));
		modal('first').controller.attach();
		await settle();
		modal('second').controller.attach();
		await settle();
		const nested = modal('inner');
		nested.controller.attach();
		expect(level('first')).toBeGreaterThan(level('second'));
		nested.controller.destroy();

		expect(level('second')).toBeGreaterThan(level('first'));
	});

	it('puts the later of two modals opened together on top', async () => {
		const upper = modal('second');
		const lower = modal('first');
		upper.controller.attach();
		lower.controller.attach();
		await settle();

		expect(document.activeElement).toBe(byId('second-button'));
		pressEscape();
		expect(upper.onEscape).toHaveBeenCalledOnce();
		expect(lower.onEscape).not.toHaveBeenCalled();
	});

	it.each([
		['nested in it', 'inner'],
		['outside it', 'second'],
	])('offers Escape to the modal opened last, %s', async (_place, id) => {
		const lower = modal('first');
		lower.controller.attach();
		await settle();
		const upper = modal(id);
		upper.controller.attach();
		await settle();

		pressEscape();
		expect(upper.onEscape).toHaveBeenCalledOnce();
		expect(lower.onEscape).not.toHaveBeenCalled();
	});
});
