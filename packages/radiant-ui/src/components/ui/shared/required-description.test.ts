import { afterEach, describe, expect, it } from 'vitest';
import { setRequiredByField, syncRequiredDescription } from './required-description';

describe('syncRequiredDescription', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('keeps an authored reference that only shares the prefix of a generated id', () => {
		document.body.innerHTML = `<div><ul role="list" aria-describedby="rui-required-note"></ul></div>`;
		const host = document.querySelector('div')!;
		const target = document.querySelector('ul')!;

		setRequiredByField(host, true, 'Required');
		syncRequiredDescription(host, target);
		const added = host.querySelector('[data-rui-required-description]')!.id;
		expect(target.getAttribute('aria-describedby')).toBe(`rui-required-note ${added}`);

		setRequiredByField(host, false, 'Required');
		syncRequiredDescription(host, target);

		expect(target.getAttribute('aria-describedby')).toBe('rui-required-note');
	});
});
