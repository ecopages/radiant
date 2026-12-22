import { state } from '@ecopages/signals';
import { describe, expect, test } from 'vitest';
import { createRoot } from '../src/index.ts';
import { jsx } from '../src/jsx-runtime.ts';
import { renderToString } from '../src/server.ts';

const values: [name: string, value: unknown, expected: string | null][] = [
	['a string', 'a b', 'a b'],
	['a list', ['a', false, 'b'], 'a b'],
	['a class map', { a: true, b: false, c: true }, 'a c'],
	['a number', 7, '7'],
	['an empty string', '', null],
	['false', false, null],
	['true', true, null],
	['null', null, null],
	['undefined', undefined, null],
];

describe.each(['class', 'classes'])('a signal in %s', (prop) => {
	test.each(values)('that holds %s', (_name, value, expected) => {
		const first = document.createElement('div');
		createRoot(first).render(jsx('p', { [prop]: state(value) }));
		expect(first.querySelector('p')!.getAttribute('class')).toBe(expected);

		const changed = document.createElement('div');
		const signal = state<unknown>('before');
		createRoot(changed).render(jsx('p', { [prop]: signal }));
		signal.set(value);
		expect(changed.querySelector('p')!.getAttribute('class')).toBe(expected);

		const server = document.createElement('div');
		server.innerHTML = renderToString(jsx('p', { [prop]: state(value) }));
		expect(server.querySelector('p')!.getAttribute('class')).toBe(expected);
	});
});
