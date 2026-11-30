import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { FormStore } from '@/lib/form/form-store';
import { announceControlConnect, registerFieldControl } from '@/lib/form/control-protocol';
import { RuiCheckbox } from '../checkbox';
import { RuiCheckboxGroup, RuiCheckboxGroupControl } from '../checkbox-group';
import { RuiField } from '../field';
import { RuiForm } from './form';

class TestDisabledControl extends HTMLElement {
	value = '';
	disabled = false;
	locked = false;

	connectedCallback(): void {
		announceControlConnect(this);
	}
}

customElements.define('test-disabled-control', TestDisabledControl);
registerFieldControl('test-disabled-control', {
	read: (host) => (host as TestDisabledControl).value,
	write: (host, value) => {
		(host as TestDisabledControl).value = String(value ?? '');
	},
	disabled: (host) => (host as TestDisabledControl).locked,
	validity: (host) => ({ valid: (host as TestDisabledControl).value !== 'bad', message: 'Invalid selection' }),
});

class TestDisabledProperty extends TestDisabledControl {}

customElements.define('test-disabled-property', TestDisabledProperty);
registerFieldControl('test-disabled-property', {
	read: (host) => (host as TestDisabledProperty).value,
	write: (host, value) => {
		(host as TestDisabledProperty).value = String(value ?? '');
	},
});

let cleanup: (() => void) | undefined;
afterEach(() => cleanup?.());

async function mount(view: JsxRenderable): Promise<HTMLFormElement> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(view);
	await new Promise(requestAnimationFrame);
	return host.querySelector('form')!;
}

it('omits disabled values and skips their rules in the built-in store', async () => {
	const submitted: unknown[] = [];
	const form = await mount(
		<RuiForm
			defaultValues={{ profile: { nickname: 'Hidden', title: 'Editor' } }}
			onSubmit={(values) => {
				submitted.push(values);
			}}
		>
			<RuiField rules={{ required: true }}>
				<input data-rui-control name="required" disabled />
			</RuiField>
			<fieldset disabled>
				<RuiField>
					<input data-rui-control name="profile.nickname" />
				</RuiField>
			</fieldset>
			<RuiField>
				<input data-rui-control name="profile.title" />
			</RuiField>
		</RuiForm>,
	);
	form.requestSubmit();
	await expect.poll(() => submitted).toEqual([{ profile: { title: 'Editor' } }]);

	form.querySelector('fieldset')!.disabled = false;
	form.querySelector<HTMLInputElement>('[name="required"]')!.disabled = false;
	form.requestSubmit();
	await expect.poll(() => form.querySelector('[name="required"]')?.getAttribute('aria-invalid')).toBe('true');
	expect(submitted).toHaveLength(1);
});

it('reads disability from a registered host property or adapter', async () => {
	const submitted: unknown[] = [];
	const form = await mount(
		<RuiForm
			onSubmit={(values) => {
				submitted.push(values);
			}}
		>
			<RuiField rules={{ required: true }} />
			<RuiField rules={{ required: true }} />
		</RuiForm>,
	);
	const property = new TestDisabledProperty();
	property.setAttribute('name', 'property');
	property.disabled = true;
	const adapter = new TestDisabledControl();
	adapter.setAttribute('name', 'adapter');
	adapter.locked = true;
	const [first, second] = form.querySelectorAll('rui-field');
	first.append(property);
	second.append(adapter);
	form.requestSubmit();
	await expect.poll(() => submitted).toEqual([{}]);

	property.disabled = false;
	adapter.locked = false;
	form.requestSubmit();
	await expect
		.poll(() => [property.getAttribute('aria-invalid'), adapter.getAttribute('aria-invalid')])
		.toEqual(['true', 'true']);
	expect(submitted).toHaveLength(1);
});

it('leaves values and native validity to a supplied store even for disabled hosts', async () => {
	const store = new FormStore();
	const form = await mount(
		<RuiForm>
			<RuiField />
		</RuiForm>,
	);
	form.closest('rui-form')!.connect(store);
	const control = new TestDisabledControl();
	control.setAttribute('name', 'locked');
	control.locked = true;
	form.querySelector('rui-field')!.append(control);
	await new Promise(requestAnimationFrame);

	control.value = 'bad';
	control.dispatchEvent(new Event('input', { bubbles: true }));
	expect(store.getValue('locked')).toBe('bad');
	expect(await store.validate(['locked'])).toEqual({ outcome: 'invalid' });
	expect(store.errors.locked).toMatchObject({ type: 'customError', message: 'Invalid selection' });
});

it('leaves a disabled option of a checkbox group out of both the submitted values and the form data', async () => {
	const submitted: unknown[] = [];
	const form = await mount(
		<RuiForm
			defaultValues={{ topics: ['news', 'travel'] }}
			onSubmit={(values) => {
				submitted.push(values);
			}}
		>
			<RuiField>
				<RuiCheckboxGroup name="topics" label="Topics" value={['news', 'travel']}>
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="news">News</RuiCheckbox>
						<RuiCheckbox value="travel" disabled>
							Travel
						</RuiCheckbox>
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		</RuiForm>,
	);

	form.requestSubmit();
	await expect.poll(() => submitted).toEqual([{ topics: ['news'] }]);
	expect(new FormData(form).getAll('topics')).toEqual(['news']);
});

it('submits a value that an enabled checkbox of the group shares with a disabled one', async () => {
	const submitted: unknown[] = [];
	const form = await mount(
		<RuiForm
			defaultValues={{ topics: ['news'] }}
			onSubmit={(values) => {
				submitted.push(values);
			}}
		>
			<RuiField>
				<RuiCheckboxGroup name="topics" label="Topics" value={['news']}>
					<RuiCheckboxGroupControl>
						<RuiCheckbox value="news">News</RuiCheckbox>
						<RuiCheckbox value="news" disabled>
							News archive
						</RuiCheckbox>
					</RuiCheckboxGroupControl>
				</RuiCheckboxGroup>
			</RuiField>
		</RuiForm>,
	);

	form.requestSubmit();
	await expect.poll(() => submitted).toEqual([{ topics: ['news'] }]);
	expect(new FormData(form).getAll('topics')).toEqual(['news']);
});
