import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import '../../contract/contract.css';
import './grid.css';
import { RbGrid } from './grid';

describe('RbGrid', () => {
	afterEach(() => document.body.replaceChildren());

	function columns(width: number, style?: string) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(<RbGrid style={style} items={['a', 'b', 'c', 'd', 'e', 'f']} />);
		const lefts = [...container.querySelectorAll('.rb-grid__item')].map(
			(item) => item.getBoundingClientRect().left,
		);
		container.remove();
		return new Set(lefts).size;
	}

	it('has as many columns as its container and their narrowest width allow', () => {
		expect([columns(300), columns(600), columns(900)]).toEqual([1, 2, 3]);
		expect(columns(900, '--rb-grid-column: 8rem')).toBe(6);
	});
});
