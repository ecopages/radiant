import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RuiTable, RuiTableBody, RuiTableCell, RuiTableColumn, RuiTableHeader, RuiTableRow } from './table';
import {
	RuiStaticTable,
	RuiStaticTableBody,
	RuiStaticTableCaption,
	RuiStaticTableCell,
	RuiStaticTableColumn,
	RuiStaticTableHeader,
	RuiStaticTableRow,
	RuiStaticTableRowHeader,
} from './view';

describe('RuiTable SSR', () => {
	it('renders grid semantics and composed rows', () => {
		const html = renderToString(
			<RuiTable label="Plants">
				<RuiTableHeader>
					<RuiTableColumn id="name" isRowHeader>
						Plant
					</RuiTableColumn>
				</RuiTableHeader>
				<RuiTableBody>
					<RuiTableRow id="aloe">
						<RuiTableCell isRowHeader>Aloe</RuiTableCell>
					</RuiTableRow>
				</RuiTableBody>
			</RuiTable>,
		);

		expect(html).toContain('<rui-table');
		expect(html).toContain('class="rui-table"');
		expect(html).toContain('role="grid"');
		expect(html).toContain('aria-label="Plants"');
		expect(html).toContain('data-table-column="name"');
		expect(html).toContain('data-table-row="aloe"');
		expect(html).toContain('Aloe');
	});
});

describe('RuiStaticTable SSR', () => {
	const html = renderToString(
		<RuiStaticTable>
			<RuiStaticTableCaption>Plants</RuiStaticTableCaption>
			<RuiStaticTableHeader>
				<RuiStaticTableColumn>Plant</RuiStaticTableColumn>
				<RuiStaticTableColumn>Cycle</RuiStaticTableColumn>
			</RuiStaticTableHeader>
			<RuiStaticTableBody>
				<RuiStaticTableRow>
					<RuiStaticTableRowHeader>Aloe</RuiStaticTableRowHeader>
					<RuiStaticTableCell>Perennial</RuiStaticTableCell>
				</RuiStaticTableRow>
			</RuiStaticTableBody>
		</RuiStaticTable>,
	);

	it('renders a native table with no element, grid or tab stop', () => {
		expect(html).toMatch(/^<table[^>]*class="rui-table rui-table--static"/);
		expect(html).not.toMatch(/<rui-|role="grid|tabindex|<button/);
	});

	it('scopes each header and states the role of each part', () => {
		expect(html).toMatch(/<th [^>]*scope="col"[^>]*role="columnheader"[^>]*>Plant</);
		expect(html).toMatch(/<th [^>]*scope="row"[^>]*role="rowheader"[^>]*>Aloe</);
		expect(html).toMatch(/<td[^>]*role="cell"[^>]*>Perennial</);
		expect(html.match(/role="rowgroup"/g)).toHaveLength(2);
		expect(html.match(/role="row"/g)).toHaveLength(2);
	});

	it('lets a row header title a group of rows', () => {
		expect(renderToString(<RuiStaticTableRowHeader scope="rowgroup">Care</RuiStaticTableRowHeader>)).toContain(
			'scope="rowgroup"',
		);
	});
});
