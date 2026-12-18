import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiRadioGroup, type RuiRadioOption } from './radio-group';
import { RuiRadioGroup as RuiRadioGroupElement } from './radio-group.script';
import { RuiField as RuiFieldElement } from '../field/field.script';
void RuiRadioGroupElement;
void RuiFieldElement;

afterEach(() => {
	document.body.innerHTML = '';
});

describe('RuiRadioGroup taking over server markup', () => {
	it('names every radio and keeps exactly the server-checked one checked when the group connects', async () => {
		document.body.innerHTML =
			'<form method="get">' +
			'<rui-radio-group name="sort" value="price-asc">' +
			'<div data-radio-group-root role="radiogroup">' +
			'<label><input type="radio" value="relevance" /></label>' +
			'<label><input type="radio" value="price-asc" checked /></label>' +
			'<label><input type="radio" value="price-desc" /></label>' +
			'</div>' +
			'</rui-radio-group>' +
			'</form>';

		await customElements.whenDefined('rui-radio-group');
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

		const radios = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
		expect(radios.map((radio) => radio.name)).toEqual(['sort', 'sort', 'sort']);
		expect(radios.filter((radio) => radio.checked).map((radio) => radio.value)).toEqual(['price-asc']);
		expect(new FormData(document.querySelector('form') as HTMLFormElement).getAll('sort')).toEqual(['price-asc']);
	});
});

async function settled(): Promise<void> {
	await customElements.whenDefined('rui-radio-group');
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

function radiosOf(host: ParentNode): HTMLInputElement[] {
	return Array.from(host.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

describe('RuiRadioGroup option descriptions', () => {
	const view = (options: RuiRadioOption[]) => <RuiRadioGroup name="plan" label="Plan" options={options} />;

	it('names a radio by its label and describes it by its description', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			view([
				{ value: 'free', label: 'Free', description: 'One project' },
				{ value: 'pro', label: 'Pro' },
			]),
		);
		await settled();

		const [free, pro] = radiosOf(host);
		await expect.element(free).toHaveAccessibleName('Free');
		await expect.element(free).toHaveAccessibleDescription('One project');
		await expect.element(pro).toHaveAccessibleName('Pro');
		expect(pro.hasAttribute('aria-describedby')).toBe(false);
	});

	it('follows the descriptions a later render adds and removes', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const root = createRoot(host);
		root.render(
			view([
				{ value: 'free', label: 'Free', description: 'One project' },
				{ value: 'pro', label: 'Pro' },
			]),
		);
		await settled();

		root.render(
			view([
				{ value: 'free', label: 'Free' },
				{ value: 'pro', label: 'Pro', description: 'Ten projects' },
			]),
		);
		await settled();

		const [free, pro] = radiosOf(host);
		expect(free.hasAttribute('aria-describedby')).toBe(false);
		await expect.element(pro).toHaveAccessibleDescription('Ten projects');
	});

	it.each<[string, JsxRenderable]>([
		[
			'options',
			<RuiRadioGroup
				name="plan"
				label="Plan"
				options={[{ value: 'free', label: 'Free', description: 'One project' }]}
			/>,
		],
		[
			'composed',
			<rui-radio-group name="plan" label="Plan">
				<div data-radio-group-root role="radiogroup">
					<label>
						<input type="radio" value="free" />
						<span>Free</span>
						<span data-option-description aria-hidden="true">
							One project
						</span>
					</label>
				</div>
			</rui-radio-group>,
		],
	])('keeps the links of an enclosing field apart from those of %s radios', async (_kind, group) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiField>
				{group}
				<RuiFieldDescription>Billed monthly</RuiFieldDescription>
				<RuiFieldError error="Pick a plan" />
			</RuiField>,
		);
		await settled();

		const [free] = radiosOf(host);
		await expect.element(free).toHaveAccessibleName('Free');
		await expect.element(free).toHaveAccessibleDescription('One project');
		await expect
			.element(host.querySelector('[role="radiogroup"]') as HTMLElement)
			.toHaveAccessibleDescription('Billed monthly Pick a plan');
	});
});
