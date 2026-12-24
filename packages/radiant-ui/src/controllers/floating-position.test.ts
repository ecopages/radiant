import { afterEach, describe, expect, it } from 'vitest';
import { applyFloatingPosition, attachFloating } from './floating-position';

describe('applyFloatingPosition', () => {
	it('does not clear author width styles when matchAnchorWidth is false', () => {
		const anchor = document.createElement('div');
		const floating = document.createElement('div');
		floating.style.width = '240px';
		document.body.append(anchor, floating);
		anchor.getBoundingClientRect = () => new DOMRect(0, 0, 100, 32);

		applyFloatingPosition(anchor, floating, 'bottom-start', 4, { matchAnchorWidth: false });

		expect(floating.style.width).toBe('240px');
		anchor.remove();
		floating.remove();
	});

	it('names the physical alignment of a bottom-start placement under a right-to-left anchor', () => {
		const anchor = document.createElement('button');
		anchor.dir = 'rtl';
		const floating = document.createElement('div');
		document.body.append(anchor, floating);
		anchor.getBoundingClientRect = () => new DOMRect(100, 100, 80, 32);

		expect(applyFloatingPosition(anchor, floating, 'bottom-start', 4)).toBe('bottom-end');
		expect(floating.getAttribute('data-placement')).toBe('bottom-end');
		anchor.remove();
		floating.remove();
	});
});

describe('applyFloatingPosition at a point', () => {
	it('places the surface at the point, and follows the element it is in', () => {
		const element = document.createElement('div');
		element.style.cssText = 'position: absolute; left: 50px; top: 40px; width: 300px; height: 200px';
		const floating = document.createElement('div');
		floating.style.cssText = 'width: 60px; height: 30px';
		document.body.append(element, floating);
		const place = () => {
			applyFloatingPosition({ element, x: 100, y: 20 }, floating, 'right-start', 2);
			const { left, top } = floating.getBoundingClientRect();
			return { left, top };
		};

		expect(place()).toEqual({ left: 152, top: 60 });
		element.style.top = '90px';
		expect(place()).toEqual({ left: 152, top: 110 });
		element.remove();
		floating.remove();
	});
});

describe('floating position inside a containing block for fixed elements', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	function mount(containerStyle: string) {
		const container = document.createElement('div');
		container.style.cssText = `position: fixed; left: 120px; top: 90px; width: 300px; height: 300px; ${containerStyle}`;
		const anchor = document.createElement('button');
		anchor.style.cssText = 'position: absolute; left: 20px; top: 20px; width: 80px; height: 30px;';
		const floating = document.createElement('div');
		floating.style.cssText = 'width: 100px; height: 40px;';
		container.append(anchor, floating);
		document.body.append(container);
		return { container, anchor, floating };
	}

	it('places the surface under the anchor when an ancestor is transformed', () => {
		const { anchor, floating } = mount('transform: translate(30px, 10px);');

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		const anchorRect = anchor.getBoundingClientRect();
		const rect = floating.getBoundingClientRect();
		expect(rect.top).toBeCloseTo(anchorRect.bottom + 8, 0);
		expect(rect.left).toBeCloseTo(anchorRect.left, 0);
	});

	it('follows an ancestor that is scaled, as a dialog surface is during its enter transition', () => {
		const { anchor, floating } = mount('transform: scale(0.8); transform-origin: top left;');

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		const anchorRect = anchor.getBoundingClientRect();
		const rect = floating.getBoundingClientRect();
		expect(rect.top).toBeCloseTo(anchorRect.bottom + 8, 0);
		expect(rect.left).toBeCloseTo(anchorRect.left, 0);
	});

	it('is unchanged when no ancestor is a containing block', () => {
		const { anchor, floating } = mount('');

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		expect(floating.getBoundingClientRect().top).toBeCloseTo(anchor.getBoundingClientRect().bottom + 8, 0);
	});

	it('positions again when a real transition ends on an ancestor and the containing block is gone', async () => {
		const { container, anchor, floating } = mount(
			'transform: translate(30px, 10px); transition: transform 60ms linear;',
		);
		const cleanup = attachFloating({ anchor, floating, getPlacement: () => 'bottom-start', gap: 8 });
		const ended = new Promise((resolve) => container.addEventListener('transitionend', resolve, { once: true }));

		container.style.transform = 'none';
		await ended;

		expect(floating.getBoundingClientRect().top).toBeCloseTo(anchor.getBoundingClientRect().bottom + 8, 0);
		cleanup();
	});
});

describe('floating surface whose anchor leaves the visible area', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	function mountInScroller() {
		const scroller = document.createElement('div');
		scroller.style.cssText = 'position: fixed; left: 0; top: 100px; width: 300px; height: 200px; overflow: auto;';
		const spacer = document.createElement('div');
		spacer.style.cssText = 'height: 1000px;';
		const anchor = document.createElement('button');
		anchor.style.cssText = 'position: absolute; left: 20px; top: 20px; width: 80px; height: 30px;';
		const floating = document.createElement('div');
		floating.style.cssText = 'width: 100px; height: 40px;';
		scroller.append(spacer, anchor);
		document.body.append(scroller, floating);
		return { scroller, anchor, floating };
	}

	it('hides the surface while the anchor is scrolled out of its clipping ancestor and shows it again', () => {
		const { scroller, anchor, floating } = mountInScroller();
		const cleanup = attachFloating({ anchor, floating, getPlacement: () => 'bottom-start', gap: 8 });
		expect(floating.style.visibility).toBe('visible');

		scroller.scrollTop = 300;
		scroller.dispatchEvent(new Event('scroll'));
		expect(floating.style.visibility).toBe('hidden');
		expect(floating.hasAttribute('data-anchor-hidden')).toBe(true);

		scroller.scrollTop = 0;
		scroller.dispatchEvent(new Event('scroll'));
		expect(floating.style.visibility).toBe('visible');
		expect(floating.hasAttribute('data-anchor-hidden')).toBe(false);
		cleanup();
	});

	it('hides the surface while the anchor is above the viewport', () => {
		const anchor = document.createElement('button');
		anchor.style.cssText = 'position: fixed; left: 20px; top: -80px; width: 80px; height: 30px;';
		const floating = document.createElement('div');
		document.body.append(anchor, floating);

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		expect(floating.style.visibility).toBe('hidden');
	});

	it('keeps the surface shown while part of the anchor is in view', () => {
		const anchor = document.createElement('button');
		anchor.style.cssText = 'position: fixed; left: 20px; top: -20px; width: 80px; height: 30px;';
		const floating = document.createElement('div');
		document.body.append(anchor, floating);

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		expect(floating.style.visibility).toBe('visible');
	});

	it('keeps the surface shown when body clips overflow, as a scroll lock does', () => {
		document.body.style.overflow = 'hidden';
		const anchor = document.createElement('button');
		anchor.style.cssText = 'position: fixed; left: 20px; top: 20px; width: 80px; height: 30px;';
		const floating = document.createElement('div');
		document.body.append(anchor, floating);

		applyFloatingPosition(anchor, floating, 'bottom-start', 8);

		expect(floating.style.visibility).toBe('visible');
		document.body.style.overflow = '';
	});
});
