import { afterEach, describe, expect, it } from 'vitest';
import { readControlValue } from '@/lib/form/control-protocol';
import { RuiForm } from '../form/form.script';
import { RuiField } from './field.script';
void RuiForm;
void RuiField;

/** Server markup of catalog controls whose entries this file never imports, so their hosts are never defined. */
const CONTROLS = `
	<rui-field>
		<rui-switch name="wifi"><input type="checkbox" data-rui-control name="wifi"></rui-switch>
	</rui-field>
	<rui-field>
		<rui-checkbox name="terms"><input type="checkbox" data-rui-control name="terms" value="on"></rui-checkbox>
	</rui-field>
	<rui-field>
		<rui-number-field name="guests">
			<input type="number" data-number-field-input data-rui-control name="guests" min="1">
		</rui-number-field>
	</rui-field>
	<rui-field>
		<rui-radio-group name="plan">
			<div data-radio-group-root role="radiogroup" data-rui-control>
				<input type="radio" name="plan" value="free">
				<input type="radio" name="plan" value="pro">
			</div>
		</rui-radio-group>
	</rui-field>
	<rui-field>
		<rui-checkbox-group name="topics">
			<div data-checkbox-group-root role="group" data-rui-control>
				<rui-checkbox value="news"><input type="checkbox" data-rui-control value="news"></rui-checkbox>
				<rui-checkbox value="tips"><input type="checkbox" data-rui-control value="tips"></rui-checkbox>
			</div>
		</rui-checkbox-group>
	</rui-field>`;

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

function build(defaults: Record<string, unknown> = {}, controls = CONTROLS) {
	const host = document.createElement('div');
	host.innerHTML = `<rui-form data-default-values='${JSON.stringify(defaults)}'><form data-ref="form" novalidate>${controls}</form></rui-form>`;
	const form = host.querySelector('form')!;
	const submissions: unknown[] = [];
	const rejections: unknown[] = [];
	host.addEventListener('rui-submit', (event) => submissions.push((event as CustomEvent).detail.values));
	host.addEventListener('rui-invalid', (event) => rejections.push((event as CustomEvent).detail.errors));
	const input = (selector: string) => host.querySelector<HTMLInputElement>(selector)!;
	const submit = async () => {
		form.requestSubmit();
		await settled();
	};
	return { host, input, submit, submissions, rejections };
}

describe('a field around a control whose entry is never imported', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('submits what the native inputs hold after the visitor changes them', async () => {
		const { host, input, submit, submissions } = build();
		document.body.append(host);
		await settled();

		input('rui-switch input').click();
		input('rui-checkbox[name="terms"] input').click();
		input('[data-number-field-input]').value = '3';
		input('[data-number-field-input]').dispatchEvent(new Event('input', { bubbles: true }));
		input('input[value="pro"]').click();
		input('input[value="news"]').click();
		input('input[value="tips"]').click();
		await submit();

		expect(customElements.get('rui-switch')).toBeUndefined();
		expect(submissions).toEqual([{ wifi: true, terms: true, guests: 3, plan: 'pro', topics: ['news', 'tips'] }]);
	});

	it('writes the form values into the native inputs', async () => {
		const defaults = { wifi: true, terms: true, guests: 2, plan: 'pro', topics: ['tips'] };
		const { host, input, submit, submissions } = build(defaults);
		document.body.append(host);
		await settled();

		expect({
			wifi: input('rui-switch input').checked,
			terms: input('rui-checkbox[name="terms"] input').checked,
			guests: input('[data-number-field-input]').value,
			plan: input('input[value="pro"]').checked,
			news: input('input[value="news"]').checked,
			tips: input('input[value="tips"]').checked,
		}).toEqual({ wifi: true, terms: true, guests: '2', plan: true, news: false, tips: true });
		await submit();
		expect(submissions).toEqual([defaults]);
	});

	it('keeps what the visitor picked before the field upgraded', async () => {
		const { host, input, submit, submissions } = build({ wifi: false, plan: 'free', topics: [] });
		input('rui-switch input').checked = true;
		input('input[value="pro"]').checked = true;
		input('input[value="news"]').checked = true;
		document.body.append(host);
		await settled();
		await submit();

		expect(submissions).toEqual([expect.objectContaining({ wifi: true, plan: 'pro', topics: ['news'] })]);
	});

	it('leaves a control whose native inputs are all disabled out of the submission', async () => {
		const { host, submit, submissions } = build(
			{},
			`<rui-field>
				<rui-switch name="wifi"><input type="checkbox" data-rui-control name="wifi" disabled></rui-switch>
			</rui-field>`,
		);
		document.body.append(host);
		await settled();
		await submit();

		expect(submissions).toEqual([{}]);
	});

	it('keeps the disabled options in the value of a checkbox group that is disabled as a whole', async () => {
		const { host, submit, submissions } = build(
			{ topics: ['news'] },
			`<rui-field>
				<rui-checkbox-group name="topics" disabled>
					<div data-checkbox-group-root role="group" data-rui-control>
						<rui-checkbox value="news"><input type="checkbox" data-rui-control value="news" disabled></rui-checkbox>
					</div>
				</rui-checkbox-group>
			</rui-field>`,
		);
		document.body.append(host);
		await settled();

		expect(readControlValue(host.querySelector<HTMLElement>('rui-checkbox-group')!)).toEqual(['news']);
		await submit();
		expect(submissions).toEqual([{}]);
	});

	it('reads and writes only the number input of a number field', async () => {
		const { host, input, submit, submissions } = build(
			{ guests: 7 },
			`<rui-field>
				<rui-number-field name="guests">
					<input type="hidden" name="unit" value="EUR">
					<input type="number" data-number-field-input data-rui-control name="guests">
				</rui-number-field>
			</rui-field>`,
		);
		document.body.append(host);
		await settled();
		await submit();

		expect(input('input[name="unit"]').value).toBe('EUR');
		expect(submissions).toEqual([{ guests: 7 }]);
	});

	it('checks an option whose value holds a comma, and trims a string of values', async () => {
		const group = (name: string) => `<rui-field>
			<rui-checkbox-group name="${name}">
				<div data-checkbox-group-root role="group" data-rui-control>
					<rui-checkbox value="Paris, FR"><input type="checkbox" data-rui-control value="Paris, FR"></rui-checkbox>
					<rui-checkbox value="news"><input type="checkbox" data-rui-control value="news"></rui-checkbox>
					<rui-checkbox value="tips"><input type="checkbox" data-rui-control value="tips"></rui-checkbox>
				</div>
			</rui-checkbox-group>
		</rui-field>`;
		const { host, submit, submissions } = build(
			{ cities: ['Paris, FR'], topics: 'news, tips' },
			group('cities') + group('topics'),
		);
		document.body.append(host);
		await settled();
		await submit();

		expect(submissions).toEqual([{ cities: ['Paris, FR'], topics: ['news', 'tips'] }]);
	});

	it('rejects a number the native input rejects', async () => {
		const { host, submit, submissions, rejections } = build({ guests: 0 });
		document.body.append(host);
		await settled();
		await submit();

		expect(submissions).toEqual([]);
		expect(rejections).toEqual([expect.objectContaining({ guests: expect.anything() })]);
	});
});
