import { afterEach, describe, expect, it } from 'vitest';
import { isMovingFocus, moveFocus } from './program-focus';

describe('moveFocus', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	it('marks the focus it causes as program focus, and only while it moves', () => {
		const button = document.createElement('button');
		document.body.append(button);
		const seen: boolean[] = [];
		button.addEventListener('focusin', () => seen.push(isMovingFocus()));

		moveFocus(button);

		expect(seen).toEqual([true]);
		expect(isMovingFocus()).toBe(false);
	});

	it('keeps marking the outer move when a handler inside it makes a nested move that causes no focus', () => {
		const a = document.createElement('button');
		const b = document.createElement('button');
		const disabled = document.createElement('button');
		disabled.disabled = true;
		document.body.append(a, b, disabled);
		a.focus();
		a.addEventListener('blur', () => moveFocus(disabled));
		const seen: boolean[] = [];
		b.addEventListener('focusin', () => seen.push(isMovingFocus()));

		moveFocus(b);

		expect(seen).toEqual([true]);
		expect(isMovingFocus()).toBe(false);
	});
});
