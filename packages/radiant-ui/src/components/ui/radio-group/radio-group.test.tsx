import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { RuiField, RuiFieldDescription, RuiFieldError } from '../field';
import { RuiForm } from '../form';
import { RuiForm as RuiFormElement } from '../form/form.script';
import { RuiRadioGroup, type RuiRadioOption } from './radio-group';
import { RuiRadioGroup as RuiRadioGroupElement } from './radio-group.script';
import { RuiField as RuiFieldElement } from '../field/field.script';
void RuiRadioGroupElement;
void RuiFieldElement;
void RuiFormElement;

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

describe('a radio added after the group connected', () => {
	const group = (disabled: boolean) => {
		const host = document.body.appendChild(document.createElement('div'));
		host.innerHTML =
			`<rui-radio-group name="plan" value="pro"${disabled ? ' disabled' : ''}>` +
			'<div data-radio-group-root role="radiogroup">' +
			'<label><input type="radio" value="free" />Free</label>' +
			'</div>' +
			'</rui-radio-group>';
		return host.querySelector('[data-radio-group-root]') as HTMLElement;
	};
	const add = (root: HTMLElement, value: string) => {
		root.insertAdjacentHTML('beforeend', `<label><input type="radio" value="${value}" />${value}</label>`);
		return root.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
	};

	it('a radio added later joins the group', async () => {
		const root = group(false);
		await settled();

		const pro = add(root, 'pro');
		await settled();

		expect({ name: pro.name, checked: pro.checked, disabled: pro.disabled }).toEqual({
			name: 'plan',
			checked: true,
			disabled: false,
		});
	});

	it('disables a radio added to a disabled group', async () => {
		const root = group(true);
		await settled();

		const team = add(root, 'team');
		await settled();

		expect(team.disabled).toBe(true);
	});
});

describe('focusing the field of a radio group, as after a failed submit', () => {
	const radios = (
		<>
			<label>
				<input type="radio" value="free" />
				Free
			</label>
			<label>
				<input type="radio" value="pro" />
				Pro
			</label>
		</>
	);

	it.each<[string, JsxRenderable]>([
		[
			'options',
			<RuiRadioGroup
				name="plan"
				label="Plan"
				options={[
					{ value: 'free', label: 'Free' },
					{ value: 'pro', label: 'Pro' },
				]}
			/>,
		],
		[
			'hand-written markup',
			<rui-radio-group name="plan">
				<div data-radio-group-root role="radiogroup" aria-label="Plan">
					{radios}
				</div>
			</rui-radio-group>,
		],
	])('focuses the checked radio of %s', async (_name, group) => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiForm>
				<RuiField>{group}</RuiField>
			</RuiForm>,
		);
		await customElements.whenDefined('rui-form');
		await settled();

		await userEvent.click(radiosOf(host)[1]!.closest('label')!);
		(document.activeElement as HTMLElement).blur();
		(host.querySelector('rui-form') as RuiFormElement).focusField(['plan']);

		expect((document.activeElement as HTMLInputElement).value).toBe('pro');
	});

	it('focuses the first enabled radio when the checked one is disabled', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		createRoot(host).render(
			<RuiForm defaultValues={{ plan: 'pro' }}>
				<RuiField>
					<RuiRadioGroup
						name="plan"
						label="Plan"
						options={[
							{ value: 'free', label: 'Free' },
							{ value: 'pro', label: 'Pro', disabled: true },
						]}
					/>
				</RuiField>
			</RuiForm>,
		);
		await customElements.whenDefined('rui-form');
		await settled();

		(host.querySelector('rui-form') as RuiFormElement).focusField(['plan']);

		expect((document.activeElement as HTMLInputElement).value).toBe('free');
	});
});
