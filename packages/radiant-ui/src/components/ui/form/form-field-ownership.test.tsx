import { createRoot, type JsxRenderable } from '@ecopages/jsx';
import { afterEach, expect, it } from 'vitest';
import { FormStore } from '@/lib/form/form-store';
import { RuiField } from '../field';
import { RuiForm } from './form';

let cleanup: (() => void) | undefined;

afterEach(() => cleanup?.());

async function mount(view: JsxRenderable): Promise<HTMLElement> {
	const host = document.createElement('div');
	document.body.append(host);
	const root = createRoot(host);
	cleanup = () => {
		root.unmount();
		host.remove();
	};
	root.render(view);
	await new Promise(requestAnimationFrame);
	return host;
}

function ownStore(host: HTMLElement): FormStore {
	const store = host.querySelector('rui-form')?.formProvider.getContext().store;
	if (!(store instanceof FormStore)) {
		throw new Error('Expected a form with its own store');
	}
	return store;
}

it('paints a registered field once when the form publishes errors', async () => {
	const host = await mount(
		<RuiForm mode="all">
			<RuiField>
				<input data-rui-control name="email" />
			</RuiField>
		</RuiForm>,
	);
	const input = host.querySelector('input')!;
	const store = ownStore(host);
	store.markTouched('email');
	const observer = new MutationObserver(() => {});
	observer.observe(input, { attributeFilter: ['aria-invalid'] });
	try {
		store.setErrors('server', { email: { message: 'Already used' } });
		expect(input.getAttribute('aria-invalid')).toBe('true');
		expect(observer.takeRecords()).toHaveLength(1);
	} finally {
		observer.disconnect();
	}
});
