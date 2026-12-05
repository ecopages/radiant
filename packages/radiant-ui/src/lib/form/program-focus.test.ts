import { afterEach, describe, expect, it } from 'vitest';
import { isProgramFocus, moveFocus } from './program-focus';

describe('moveFocus', () => {
	afterEach(() => {
		document.body.replaceChildren();
	});

	it('marks the focusin it causes as program focus, and no other', () => {
		const button = document.createElement('button');
		const other = document.createElement('button');
		document.body.append(button, other);
		const seen: boolean[] = [];
		document.addEventListener('focusin', (event) => seen.push(isProgramFocus(event)), { capture: true });

		moveFocus(button);
		other.focus();

		expect(seen).toEqual([true, false]);
	});

	it('answers for an event whose propagation a handler stopped', () => {
		const wrapper = document.createElement('div');
		const button = document.createElement('button');
		wrapper.append(button);
		document.body.append(wrapper);
		let seen: Event | undefined;
		wrapper.addEventListener('focusin', (event) => {
			seen = event;
			event.stopPropagation();
		});

		moveFocus(button);

		expect(seen && isProgramFocus(seen)).toBe(true);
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
		b.addEventListener('focusin', (event) => seen.push(isProgramFocus(event)));

		moveFocus(b);

		expect(seen).toEqual([true]);
	});
});
