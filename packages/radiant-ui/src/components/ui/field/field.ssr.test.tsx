import '@ecopages/radiant/server/install-ssr-runtime';
import { renderToString } from '@ecopages/jsx/server';
import { withRadiantServerCustomElementRenderBridge } from '@ecopages/radiant/server/radiant-element-ssr';
import { describe, expect, it } from 'vitest';
import { RuiField } from './field';
import { RuiFieldElement } from './index';
import { RuiFieldError } from './field-error';
import { RuiRadioGroup } from '../radio-group';
import { RuiCheckboxGroup } from '../checkbox-group';
import { RuiInput } from '../input';
import { RuiSwitch } from '../switch';
import { RuiCheckbox } from '../checkbox';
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
		['date field', <RuiDateField name="topic" />, /<rui-date-field[^>]*>/],
	])('%s', (_label, control, submitter) => {
		const html = render(<RuiField>{control}</RuiField>);
		const tag = html.match(submitter)?.[0];

		expect(nameOf(tag)).toBe('topic');
		if (_label !== 'date field') {
			expect(tag).toMatch(/\sdisabled(?=[\s=>])/);
		}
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

describe('RuiCheckboxGroup names in server markup', () => {
	it('writes its name on the checkboxes it renders from options', () => {
		const html = render(
			<RuiCheckboxGroup
				name="topics"
				options={[
					{ value: 'news', label: 'News' },
					{ value: 'travel', label: 'Travel' },
				]}
			/>,
		);

		expect((html.match(/<input[^>]*\stype="checkbox"[^>]*>/g) ?? []).map(nameOf)).toEqual(['topics', 'topics']);
	});

	it('leaves the names of composed checkboxes to the checkboxes', () => {
		const html = render(
			<RuiCheckboxGroup name="topics">
				<RuiCheckbox name="news" value="news" />
				<RuiCheckbox name="travel" value="travel" />
			</RuiCheckboxGroup>,
		);

		expect((html.match(/<input[^>]*\stype="checkbox"[^>]*>/g) ?? []).map(nameOf)).toEqual(['news', 'travel']);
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
