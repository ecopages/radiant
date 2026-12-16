import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiNumberField, RuiNumberFieldGroup, RuiNumberFieldInput } from './number-field';

describe('RuiNumberFieldInput SSR', () => {
	it('forwards native input attributes', () => {
		const html = renderToString(<RuiNumberFieldInput required name="qty" />);

		expect(html).toContain('required');
		expect(html).toContain('name="qty"');
	});

	it('is a number input', () => {
		expect(renderToString(<RuiNumberFieldInput />)).toMatch(/\stype="number"/);
	});
});

function innerInput(html: string): string {
	const tag = html.match(/<input[^>]*data-number-field-input[^>]*>/)?.[0];
	if (!tag) throw new Error('no inner input in the server markup');
	return tag;
}

const render = (node: Parameters<typeof renderToString>[0]) =>
	withRadiantServerCustomElementRenderBridge(() => renderToString(node));

describe('RuiNumberField SSR', () => {
	it('renders the name, value and constraints on the native input', () => {
		const html = render(
			<form method="post">
				<RuiNumberField name="quantity" value={9} minValue={0} maxValue={10} step={3} />
			</form>,
		);

		const input = innerInput(html);
		expect(input).toMatch(/\stype="number"/);
		expect(input).toContain('name="quantity"');
		expect(input).toContain('value="9"');
		expect(input).toContain('min="0"');
		expect(input).toContain('max="10"');
		expect(input).toContain('step="3"');
	});

	it('keeps the value on the input, not on the host', () => {
		const html = render(<RuiNumberField name="quantity" value={9} />);

		expect(html.match(/<rui-number-field[^>]*>/)?.[0]).not.toMatch(/\svalue=/);
		expect(innerInput(html)).toContain('value="9"');
	});

	it('renders the value the author writes on a composed input', () => {
		const html = render(
			<RuiNumberField name="quantity" minValue={0}>
				<RuiNumberFieldGroup>
					<RuiNumberFieldInput value={4} />
				</RuiNumberFieldGroup>
			</RuiNumberField>,
		);

		expect(innerInput(html)).toContain('value="4"');
		expect(innerInput(html)).toContain('name="quantity"');
	});

	it('writes a fractional value as the browser reads it', () => {
		expect(innerInput(render(<RuiNumberField name="price" value={1234.5} />))).toContain('value="1234.5"');
	});

	it('leaves out value for an empty field, name for an unnamed one and the unbounded limits', () => {
		const input = innerInput(render(<RuiNumberField />));

		expect(input).not.toMatch(/\sname=/);
		expect(input).not.toMatch(/\svalue=/);
		expect(input).not.toMatch(/\s(min|max)=/);
		expect(input).not.toContain('Infinity');
	});

	it('marks the input disabled and read-only', () => {
		const input = innerInput(render(<RuiNumberField name="qty" value={2} disabled readOnly />));

		expect(input).toMatch(/\sdisabled(?=[\s=>])/);
		expect(input).toMatch(/\sreadonly(?=[\s=>])/);
	});

	it('renders the stepper layout on the host, so the first paint has it', () => {
		const html = render(<RuiNumberField name="qty" stepperLayout="sides" />);

		expect(html.match(/<rui-number-field[^>]*>/)?.[0]).toContain('stepper-layout="sides"');
	});

	it('leaves the input editable otherwise', () => {
		const input = innerInput(render(<RuiNumberField name="qty" value={2} />));

		expect(input).not.toMatch(/\sdisabled/);
		expect(input).not.toMatch(/\sreadonly/);
	});
});
