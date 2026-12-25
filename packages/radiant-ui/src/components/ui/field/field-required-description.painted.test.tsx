import { afterEach, describe, expect, it } from 'vitest';
import { RadiantElement, bindTo, customElement, state } from '@ecopages/radiant';
import { contextSelector } from '@ecopages/radiant/context';
import { registerFieldControl } from '@/lib/form/control-protocol';
import { RuiTagGroup as RuiTagGroupElement } from '../tag-group/tag-group.script';
import { fieldAria, fieldAriaBindings } from './field-aria';
import { fieldContext, type FieldContextValue } from './field-context';
import { RuiField as RuiFieldElement } from './field.script';
void RuiTagGroupElement;
void RuiFieldElement;

/** Keeps authored DOM and binds the field's ARIA state onto its group. */
@customElement('x-required-bound')
class RequiredBound extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('[role="group"]', 'group'))
	@state
	field?: FieldContextValue = undefined;
}

/** Owns a `render()` tree and spreads the field's ARIA state on its group. */
@customElement('x-required-render')
class RequiredRender extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@state
	field?: FieldContextValue = undefined;

	override render() {
		return (
			<div role="group" {...fieldAria(this.field, 'group')}>
				<input type="checkbox" aria-label="Cat" />
			</div>
		);
	}
}

/** Wraps a tag group and binds the field's ARIA state onto its list. */
@customElement('x-required-tags')
class RequiredTags extends RadiantElement {
	@contextSelector({ context: fieldContext })
	@bindTo(fieldAriaBindings('[data-tag-list]', 'list'))
	@state
	field?: FieldContextValue = undefined;
}

void RequiredBound;
void RequiredRender;
void RequiredTags;

for (const tag of ['x-required-bound', 'x-required-render', 'x-required-tags']) {
	registerFieldControl(tag, { read: () => [], write: () => {} });
}

async function flush(): Promise<void> {
	await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
	await new Promise((resolve) => setTimeout(resolve, 0));
}

function mount(control: string): HTMLElement {
	const field = document.createElement('rui-field');
	field.setAttribute('required', '');
	field.innerHTML = `${control}<p data-rui-field-description>Any pet</p>`;
	document.body.append(field);
	return field;
}

/** The texts the group is described by, in the order they are read. */
function descriptions(field: HTMLElement, group = '[role="group"]'): string[] {
	const ids = field.querySelector(group)!.getAttribute('aria-describedby')?.split(' ') ?? [];
	return ids.map((id) => document.getElementById(id)?.textContent?.trim() ?? `missing ${id}`);
}

const bound = `<x-required-bound data-rui-aria-target='[role="group"]'><div role="group"></div></x-required-bound>`;
const rendered = `<x-required-render data-rui-aria-target='[role="group"]'></x-required-render>`;

describe('a required field whose painted target is a group', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each([
		['bound onto', bound],
		['spread onto', rendered],
	])('says it in the description %s the target, while it is required', async (_how, control) => {
		const field = mount(control) as RuiFieldElement;
		await flush();
		expect(descriptions(field)).toEqual(['Any pet', 'Required']);
		expect(field.querySelector('[role="group"]')!.hasAttribute('aria-required')).toBe(false);

		field.required = false;
		await flush();
		expect(descriptions(field)).toEqual(['Any pet']);
		expect(field.querySelector('[data-rui-required-description]')).toBeNull();

		field.required = true;
		await flush();
		expect(descriptions(field)).toEqual(['Any pet', 'Required']);
	});

	it('says it with the `requiredText` of the field', async () => {
		const field = mount(bound) as RuiFieldElement;
		field.requiredText = 'Obligatoire';
		await flush();
		expect(descriptions(field)).toEqual(['Any pet', 'Obligatoire']);

		field.requiredText = 'Pflichtfeld';
		await flush();
		expect(descriptions(field)).toEqual(['Any pet', 'Pflichtfeld']);
	});

	it('keeps the one the server rendered and listed on the target', async () => {
		const id = `rui-required-r${'0'.repeat(32)}`;
		const field = document.createElement('rui-field');
		field.setAttribute('required', '');
		field.innerHTML = `
			<x-required-bound data-rui-aria-target='[role="group"]'><div role="group" aria-describedby="${id}"></div></x-required-bound>
			<span id="${id}" data-rui-required-description hidden>Required</span>`;
		document.body.append(field);
		await flush();

		expect(descriptions(field)).toEqual(['Required']);
		expect(field.querySelectorAll('[data-rui-required-description]')).toHaveLength(1);
	});

	it('says it once around a tag group that says it itself', async () => {
		const field = mount(
			`<x-required-tags data-rui-aria-target="[data-tag-list]">
				<rui-tag-group required><div data-tag-list><span data-tag data-value="cat">Cat</span></div></rui-tag-group>
			</x-required-tags>`,
		);
		await flush();
		field.setAttribute('error', 'Pick one');
		await flush();

		expect(descriptions(field, '[data-tag-list]').filter((text) => text === 'Required')).toHaveLength(1);
	});

	const wrappedTags = (required = '') =>
		`<x-required-tags data-rui-aria-target="[data-tag-list]">
			<rui-tag-group ${required}><div data-tag-list><span data-tag data-value="cat">Cat</span></div></rui-tag-group>
		</x-required-tags>`;

	it.each([
		['is not required', ''],
		['is required too', 'required'],
	])('still says it after a tag group that %s syncs its list again', async (_state, required) => {
		const field = mount(wrappedTags(required));
		await flush();

		field.querySelector('rui-tag-group')!.setAttribute('label', 'Pets');
		await flush();

		expect(descriptions(field, '[data-tag-list]')).toEqual(['Any pet', 'Required']);
	});

	it.each([
		['starts required', 'required'],
		['becomes required', ''],
	])('says it once when the tag group inside %s and then changes', async (_state, required) => {
		const field = mount(wrappedTags(required));
		await flush();
		const group = field.querySelector('rui-tag-group')!;

		group.toggleAttribute('required');
		await flush();
		expect(descriptions(field, '[data-tag-list]')).toEqual(['Any pet', 'Required']);
		group.toggleAttribute('required');
		await flush();
		expect(descriptions(field, '[data-tag-list]')).toEqual(['Any pet', 'Required']);
	});
});

describe('a tag group that is required itself, inside a painted wrapper', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('describes the list whether or not the field is required too, always once', async () => {
		const field = mount(
			`<x-required-tags data-rui-aria-target="[data-tag-list]">
				<rui-tag-group required><div data-tag-list><span data-tag data-value="cat">Cat</span></div></rui-tag-group>
			</x-required-tags>`,
		) as RuiFieldElement;
		await flush();
		const said = () => descriptions(field, '[data-tag-list]');
		const group = field.querySelector('rui-tag-group')!;
		expect(said()).toEqual(['Any pet', 'Required']);

		field.required = false;
		await flush();
		expect(said()).toEqual(['Any pet', 'Required']);
		field.required = true;
		await flush();
		expect(said()).toEqual(['Any pet', 'Required']);
		group.toggleAttribute('required');
		await flush();
		expect(said()).toEqual(['Any pet', 'Required']);
		field.required = false;
		await flush();
		expect(said()).toEqual(['Any pet']);
		group.toggleAttribute('required');
		await flush();
		expect(said()).toEqual(['Any pet', 'Required']);
	});
});

describe('a tag group that is required itself, in a field that is not', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('describes the list from the start', async () => {
		const field = document.createElement('rui-field');
		field.innerHTML = `
			<x-required-tags data-rui-aria-target="[data-tag-list]">
				<rui-tag-group required><div data-tag-list><span data-tag data-value="cat">Cat</span></div></rui-tag-group>
			</x-required-tags>
			<p data-rui-field-description>Any pet</p>`;
		document.body.append(field);
		await flush();

		expect(descriptions(field, '[data-tag-list]')).toEqual(['Any pet', 'Required']);
	});
});

describe('the selectors of fieldAriaBindings', () => {
	it('mark each member of a list, and no comma inside quotes or parentheses', () => {
		const [marker, id] = fieldAriaBindings('input:not([data-kind="a,b"]), :is(select, textarea)') as Array<{
			selector: string;
		}>;

		expect(marker.selector).toBe('input:not([data-kind="a,b"]), :is(select, textarea)');
		expect(id.selector).toBe(
			'input:not([data-kind="a,b"])[data-rui-field-managed], :is(select, textarea)[data-rui-field-managed]',
		);
	});
});
