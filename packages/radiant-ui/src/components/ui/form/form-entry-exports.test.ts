import { describe, expect, it } from 'vitest';
import { readControlName } from './index';

describe('the form entry', () => {
	it('exports readControlName, the name a field registers a control under', () => {
		const input = document.createElement('input');
		input.setAttribute('name', ' qty ');

		expect(readControlName(input)).toBe('qty');
		expect(readControlName(null)).toBe('');
	});
});
