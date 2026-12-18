import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RadiantElement, bindTo, customElement, state } from '@ecopages/radiant';
import { contextSelector } from '@ecopages/radiant/context';
import type { JsxRenderable } from '@ecopages/jsx';
import { registerFieldControl } from '@/lib/form/control-protocol';
import { fieldAria, fieldAriaBindings } from './field-aria';
import { fieldContext, type FieldContextValue } from './field-context';
import { RuiLabel } from '../label';
import { RuiField } from './field';
import { RuiFieldElement } from './index';
import { RuiFieldError } from './field-error';
import { RuiRadioGroup } from '../radio-group';
import { RuiInput } from '../input';
import { RuiSwitch } from '../switch';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiTagGroup } from '../tag-group';
import { RuiSlider } from '../slider';
import { RuiKnob } from '../knob';
import { RuiNumberField } from '../number-field';
import { RuiDateInput } from '../date-input';
import { RuiDateField } from '../date-field';
import { RuiDateRangePicker } from '../date-range-picker';

const render = (node: Parameters<typeof renderToString>[0]) =>
	withRadiantServerCustomElementRenderBridge(() => renderToString(node));

const nameOf = (tag: string | undefined) => tag?.match(/\sname="([^"]*)"/)?.[1];

describe('a control in a RuiField carries its own name and disabled state in server markup', () => {
	it.each([
		['native input', <RuiInput name="topic" disabled />, /<input[^>]*>/],
		['switch', <RuiSwitch name="topic" disabled />, /<input[^>]*\stype="checkbox"[^>]*>/],
		['checkbox', <RuiCheckbox name="topic" value="a" disabled />, /<input[^>]*\stype="checkbox"[^>]*>/],
		[
			'number field',
			<RuiNumberField name="topic" value={2} disabled />,
			/<input[^>]*data-number-field-input[^>]*>/,
		],
		['slider', <RuiSlider name="topic" value={3} disabled />, /<rui-slider[^>]*>/],
		['knob', <RuiKnob name="topic" value={3} disabled />, /<rui-knob[^>]*>/],
		['date input', <RuiDateInput name="topic" disabled />, /<rui-date-input[^>]*>/],
	])('%s', (_label, control, submitter) => {
		const html = render(<RuiField>{control}</RuiField>);
		const tag = html.match(submitter)?.[0];

		expect(nameOf(tag)).toBe('topic');
		expect(tag).toMatch(/\sdisabled(?=[\s=>])/);
	});

	it('date field: names its host', () => {
		const tag = render(
			<RuiField>
				<RuiDateField name="topic" />
			</RuiField>,
		).match(/<rui-date-field[^>]*>/)?.[0];

		expect(nameOf(tag)).toBe('topic');
	});

	it('does not name or disable a control that has neither', () => {
		const tag = render(
			<RuiField>
				<RuiInput />
			</RuiField>,
		).match(/<input[^>]*>/)?.[0];

		expect(tag).not.toMatch(/\sname=/);
		expect(tag).not.toMatch(/\sdisabled/);
	});

	it('keeps the names of each input of a date range picker', () => {
		const html = render(
			<RuiField>
				<RuiDateRangePicker name="trip" startName="arrival" endName="departure" />
			</RuiField>,
		);

		expect(html).toMatch(/<rui-date-input[^>]*\sname="arrival"[^>]*\sdata-range-start/);
		expect(html).toMatch(/<rui-date-input[^>]*\sname="departure"[^>]*\sdata-range-end/);
	});

	it('names the radios of a radio group by the group and checks the matching one', () => {
		const html = render(
			<RuiField>
				<RuiRadioGroup
					name="size"
					value="m"
					options={[
						{ value: 's', label: 'S' },
						{ value: 'm', label: 'M' },
					]}
				/>
			</RuiField>,
		);

		const radios = (html.match(/<input[^>]*type="radio"[^>]*>/g) ?? []).map((tag) => [
			nameOf(tag),
			/\schecked(?=[\s=>])/.test(tag),
		]);
		expect(radios).toEqual([
			['size', false],
			['size', true],
		]);
	});

	it('gives two radio groups in one form their own names', () => {
		const html = render(
			<form method="get">
				<RuiField>
					<RuiRadioGroup name="size" value="m" options={[{ value: 'm', label: 'M' }]} />
				</RuiField>
				<RuiField>
					<RuiRadioGroup name="color" value="red" options={[{ value: 'red', label: 'Red' }]} />
				</RuiField>
			</form>,
		);

		expect((html.match(/<input[^>]*type="radio"[^>]*>/g) ?? []).map(nameOf)).toEqual(['size', 'color']);
	});
});

describe('RuiField with a nested field', () => {
	it('keeps the error regions of a nested field out of the description of an outer headless field', () => {
		const html = render(
			<RuiFieldElement>
				<RuiField>
					<RuiInput name="inner" />
					<RuiFieldError error="Inner problem" />
				</RuiField>
				<div>
					<input data-rui-control type="text" name="outer" />
				</div>
			</RuiFieldElement>,
		);

		const [inner, outer] = html.match(/<input[^>]*>/g) ?? [];
		expect(inner).toMatch(/aria-describedby="[^"]*controlled-error/);
		expect(outer).not.toMatch(/aria-describedby="[^"]*controlled-error/);
	});
});

@customElement('x-ssr-painted', { hostAttributes: { 'data-rui-aria-target': '[data-ref="target"]' } })
class SsrPainted extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@state
	field?: FieldContextValue = undefined;

	override render(): JsxRenderable {
		return <input data-ref="target" type="text" {...fieldAria(this.field)} />;
	}
}

@customElement('x-ssr-bound', { hostAttributes: { 'data-rui-aria-target': 'input, textarea' } })
class SsrBound extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('input, textarea'))
	@state
	field?: FieldContextValue = undefined;
}

void SsrPainted;
void SsrBound;
registerFieldControl('x-ssr-bound', { read: () => '', write: () => {} });
registerFieldControl('x-ssr-painted', { read: () => '', write: () => {} });

describe('RuiField with a host that paints its own ARIA', () => {
	it('renders its label and the target the host paints on the server', () => {
		const html = render(
			<RuiField>
				<RuiLabel>Code</RuiLabel>
				<x-ssr-painted name="code"></x-ssr-painted>
			</RuiField>,
		);

		expect(html).toMatch(/<label[^>]*>Code<\/label>/);
		expect(html).toMatch(/<input[^>]*data-ref="target"/);
	});

	it('keeps the for the author set on the label', () => {
		const html = render(
			<RuiField>
				<RuiLabel htmlFor="code-input">Code</RuiLabel>
				<x-ssr-painted name="code"></x-ssr-painted>
			</RuiField>,
		);

		expect(html).toMatch(/<label[^>]*\sfor="code-input"[^>]*>Code<\/label>/);
	});
});

describe('RuiField with a host that binds its ARIA onto authored markup', () => {
	it('renders on the server and keeps the aria-describedby of the target', () => {
		const html = render(
			<RuiField>
				<x-ssr-bound name="code">
					<input aria-describedby="us-format" />
				</x-ssr-bound>
				<p data-rui-field-description>Five digits</p>
			</RuiField>,
		);

		expect(html).toMatch(/<input[^>]*aria-describedby="us-format"/);
	});
});

describe('RuiField with a pattern rule', () => {
	it('carries the source and flags of the pattern in the server markup', () => {
		const html = withRadiantServerCustomElementRenderBridge(() =>
			renderToString(
				<RuiField rules={{ pattern: { value: /^[a-z]+$/i, message: 'Letters only' } }}>
					<RuiInput name="code" />
				</RuiField>,
				{ mode: 'hydrate' },
			),
		);

		expect(html).toContain(
			'"hydrationPattern":{"value":{"source":"^[a-z]+$","flags":"i"},"message":"Letters only"}',
		);
	});
});

describe('a required group in server markup', () => {
	it.each([
		['checkbox group', <RuiCheckboxGroup name="topics" options={[{ value: 'news', label: 'News' }]} />],
		['tag group', <RuiTagGroup name="topics" tags={[{ value: 'news', label: 'News' }]} />],
	])('says in the description of a %s that it is required', (_name, group) => {
		const html = render(<RuiField required>{group}</RuiField>);
		const id = html.match(
			/<span[^>]*\sid="(rui-required-[^"]+)"[^>]*data-rui-required-description[^>]*>Required<\/span>/,
		)?.[1];

		expect(id).toBeDefined();
		expect(html).toContain(`aria-describedby="${id}"`);
	});
});

describe('the `requiredText` of a RuiField in server markup', () => {
	it('is the text of the group and an attribute the browser reads it from', () => {
		const html = render(
			<RuiField required requiredText="Obligatoire">
				<RuiCheckboxGroup name="topics" options={[{ value: 'news', label: 'News' }]} />
			</RuiField>,
		);

		expect(html).toMatch(/<rui-field[^>]*\srequired-text="Obligatoire"/);
		expect(html).toMatch(/data-rui-required-description[^>]*>Obligatoire<\/span>/);
	});
});

describe('a date input in a RuiField in server markup', () => {
	const segmentsOf = (html: string) => html.match(/<span[^>]*\sdata-date-segment[^>]*>/g) ?? [];

	it.each([
		['the required attribute', { required: true }, 'aria-required'],
		['a required rule', { rules: { required: true } }, 'aria-required'],
		['the invalid attribute', { invalid: true }, 'aria-invalid'],
		['an error', { error: 'Pick a date.' }, 'aria-invalid'],
	])('marks each segment for %s', (_name, props, attribute) => {
		const segments = segmentsOf(
			render(
				<RuiField {...props}>
					<RuiDateInput name="due" />
				</RuiField>,
			),
		);

		expect(segments).toHaveLength(3);
		expect(segments.filter((segment) => segment.includes(`${attribute}="true"`))).toHaveLength(3);
	});
});
