import { createRoot } from '@ecopages/jsx/client';
import { afterEach, describe, expect, it } from 'vitest';
import './pagination.css';
import { RuiPaginationNav } from './pagination';
import { RuiPaginationEllipsis, RuiPaginationList } from './pagination-parts';

describe('the narrow chrome of a pagination', () => {
	afterEach(() => document.body.replaceChildren());

	function ellipsisDisplay(view: ReturnType<typeof RuiPaginationList>) {
		const container = document.createElement('div');
		container.className = 'rui-pagination--compact';
		document.body.append(container);
		createRoot(container).render(view);
		return getComputedStyle(container.querySelector('.rui-pagination__ellipsis')!).display;
	}

	it('hides a gap where the position takes the place of the numbers', () => {
		expect(ellipsisDisplay(<RuiPaginationNav label="Pages" page={10} pageCount={20} />)).toBe('none');
	});

	it('keeps the gap of a row that has no position to show, such as one drawn from the parts', () => {
		expect(
			ellipsisDisplay(
				<RuiPaginationList>
					<RuiPaginationEllipsis />
				</RuiPaginationList>,
			),
		).not.toBe('none');
	});
});
