import { afterEach, describe, expect, it } from 'vitest';
import { RadiantElement, bindTo, customElement, prop, state } from '@ecopages/radiant';
import { contextSelector } from '@ecopages/radiant/context';
import { fieldAria, fieldAriaBindings } from '../field/field-aria';
import { fieldContext, type FieldContextValue } from '../field/field-context';
import { RuiField as RuiFieldElement } from '../field/field.script';
import { registerFieldControl } from '@/lib/form/control-protocol';
void RuiFieldElement;

/** A control host with authored DOM, whose target already names a description of its own. */
@customElement('x-hinted-code')
class HintedCode extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('input'))
	@state
	field?: FieldContextValue = undefined;
}

/** A control host with a `render()` tree, whose target already names a description of its own. */
@customElement('x-hinted-render')
class HintedRender extends RadiantElement {
	@prop({ type: Boolean, defaultValue: true }) ready: boolean;

	@contextSelector({ context: fieldContext })
	@state
	field?: FieldContextValue = undefined;

	override render() {
		return <div>{this.ready ? <input aria-describedby="code-hint" {...fieldAria(this.field)} /> : null}</div>;
	}
}

void HintedCode;
void HintedRender;

for (const tag of ['x-hinted-code', 'x-hinted-render']) {
	registerFieldControl(tag, {
		read: (host) => host.querySelector('input')?.value ?? '',
		write: (host, value) => {
			const input = host.querySelector('input');
			if (input) input.value = String(value ?? '');
		},
	});
}

async function flush(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	await new Promise((resolve) => setTimeout(resolve, 0));
}

function mount(markup: string): HTMLElement {
	const field = document.createElement('rui-field');
	field.innerHTML = markup;
	document.body.append(field);
	return field;
}

const describedBy = (element: Element) => element.getAttribute('aria-describedby')?.split(' ') ?? [];

afterEach(() => {
	document.body.innerHTML = '';
});

describe.each(['x-hinted-code', 'x-hinted-render'])('an authored aria-describedby on the target of %s', (tag) => {
	const host = `<${tag} data-rui-aria-target="input">${tag === 'x-hinted-code' ? '<input aria-describedby="code-hint" />' : ''}</${tag}>`;

	it('stays while the field has nothing to describe', async () => {
		const field = mount(`${host}<p data-rui-field-error></p>`);
		await flush();

		expect(describedBy(field.querySelector('input')!)).toEqual(['code-hint']);
	});

	it('is listed before the description and the error of the field, and outlives the error', async () => {
		const field = mount(`${host}<p data-rui-field-description>Six digits</p><p data-rui-field-error></p>`);
		await flush();
		const input = field.querySelector('input')!;
		const descriptionId = field.querySelector('[data-rui-field-description]')!.id;
		expect(describedBy(input)).toEqual(['code-hint', descriptionId]);

		field.setAttribute('error', 'Wrong code');
		await flush();
		const errorId = field.querySelector('[data-rui-field-error]')!.id;
		expect(describedBy(input)).toEqual(['code-hint', descriptionId, errorId]);

		field.removeAttribute('error');
		await flush();
		expect(describedBy(input)).toEqual(['code-hint', descriptionId]);
	});
});

describe('an authored aria-describedby on a target that renders later', () => {
	it('is listed before the ids of the field', async () => {
		const field = document.createElement('rui-field');
		field.innerHTML = `<x-hinted-render data-rui-aria-target="input"></x-hinted-render><p data-rui-field-description>Six digits</p>`;
		const host = field.querySelector('x-hinted-render') as HintedRender;
		host.ready = false;
		document.body.append(field);
		await flush();

		host.ready = true;
		await flush();

		expect(describedBy(field.querySelector('input')!)).toEqual([
			'code-hint',
			field.querySelector('[data-rui-field-description]')!.id,
		]);
	});
});

describe('authored ids on the description and the error of a field', () => {
	const markup = `
		<input data-rui-control aria-describedby="code-hint" />
		<p data-rui-field-description id="code-description">Six digits</p>
		<p data-rui-field-error id="code-error"></p>
	`;

	it('stay, and the control is described by them', async () => {
		const field = mount(markup);
		await flush();
		const input = field.querySelector('input')!;
		expect(field.querySelector('[data-rui-field-description]')!.id).toBe('code-description');
		expect(describedBy(input)).toEqual(['code-hint', 'code-description']);

		field.setAttribute('error', 'Wrong code');
		await flush();
		expect(field.querySelector('[data-rui-field-error]')!.id).toBe('code-error');
		expect(describedBy(input)).toEqual(['code-hint', 'code-description', 'code-error']);

		field.removeAttribute('error');
		await flush();
		expect(describedBy(input)).toEqual(['code-hint', 'code-description']);
	});

	it('leave the control with the description once it is removed', async () => {
		const field = mount(markup);
		await flush();
		field.querySelector('[data-rui-field-description]')!.remove();
		field.setAttribute('error', 'Wrong code');
		await flush();

		expect(describedBy(field.querySelector('input')!)).toEqual(['code-hint', 'code-error']);
	});

	it('are what the field publishes on its context', async () => {
		const field = mount(`
			<x-hinted-code data-rui-aria-target="input"><input /></x-hinted-code>
			<p data-rui-field-description id="code-description">Six digits</p>
			<p data-rui-field-error id="code-error"></p>
		`);
		await flush();

		const { field: published } = field.querySelector('x-hinted-code') as HintedCode;
		expect(published?.descriptionId).toBe('code-description');
		expect(published?.errorId).toBe('code-error');
	});

	it('are not taken from an id a field generated, which a copied field would repeat', async () => {
		const first = mount(`<input data-rui-control /><p data-rui-field-description>Six digits</p>`);
		await flush();
		const copy = first.cloneNode(true) as HTMLElement;
		document.body.append(copy);
		await flush();

		const id = (field: HTMLElement) => field.querySelector('[data-rui-field-description]')!.id;
		expect(id(copy)).not.toBe(id(first));
		expect(describedBy(copy.querySelector('input')!)).toEqual([id(copy)]);
	});
});
