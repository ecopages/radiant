import { describe, expect, it } from 'vitest';
import { RadiantElement, customElement, runSsrPreparationCallbacks } from '@ecopages/radiant';
import { onContextUpdate } from '@ecopages/radiant/context';
import { fieldContext } from './field-context';
import { RUI_FIELD_MANAGED_ATTR } from '@/lib/form/control-protocol';
import { RuiField as RuiFieldElement } from './field.script';
import { RuiForm as RuiFormElement } from '../form/form.script';
import { findFieldError } from '@/lib/form/control-protocol';
import type { FieldRules } from '@/lib/form/types';
void RuiFieldElement;
void RuiFormElement;

const patternsRead: unknown[] = [];

@customElement('x-pattern-reader')
class PatternReader extends RadiantElement {
	@onContextUpdate({ context: fieldContext, select: (field) => field.rules?.pattern })
	readPattern(pattern: FieldRules['pattern']): void {
		if (pattern !== undefined) {
			patternsRead.push(pattern);
		}
	}
}
void PatternReader;

async function flushRender(): Promise<void> {
	await new Promise<void>((resolve) => {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => resolve());
		});
	});
}

/**
 * Puts the hydration script the server emits for `rules` into a `rui-field` no `rules` prop ever reaches, then submits
 * `value` through its form and returns how the submission ended and the error the field shows.
 */
async function submitAfterSsr(rules: FieldRules, value: string): Promise<[outcome: string, error: string]> {
	const serverField = document.createElement('rui-field') as RuiFieldElement;
	serverField.rules = rules;
	runSsrPreparationCallbacks(serverField);

	document.body.innerHTML =
		'<rui-form><form data-ref="form" novalidate><rui-field>' +
		serverField.fieldProvider.renderHydrationScriptTag() +
		'<input name="code" data-rui-control />' +
		'<p data-rui-field-error role="alert" hidden></p>' +
		'</rui-field></form></rui-form>';
	await flushRender();

	const form = document.querySelector('rui-form') as RuiFormElement;
	const settled = new Promise<string>((resolve) => {
		form.addEventListener('rui-submit', (event) => resolve(event.type), { once: true });
		form.addEventListener('rui-invalid', (event) => resolve(event.type), { once: true });
	});
	const input = form.querySelector('input') as HTMLInputElement;
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
	(form.querySelector('form') as HTMLFormElement).requestSubmit();
	const outcome = await settled;
	await flushRender();

	const message = findFieldError(form.querySelector('rui-field') as RuiFieldElement)?.textContent ?? '';
	document.body.innerHTML = '';
	return [outcome, message];
}

describe('RuiField rules hydration via fieldContext', () => {
	it.each<[string, FieldRules, string, string, string]>([
		[
			'rejects what a bare pattern does not match',
			{ pattern: /^[a-z]+$/ },
			'abc1',
			'rui-invalid',
			'Invalid format',
		],
		['accepts what a bare pattern matches', { pattern: /^[a-z]+$/ }, 'abc', 'rui-submit', ''],
		[
			'shows the message given with a pattern',
			{ pattern: { value: /^[a-z]+$/, message: 'Letters only' } },
			'abc1',
			'rui-invalid',
			'Letters only',
		],
		['keeps the flags of a bare pattern', { pattern: /^[a-z]+$/i }, 'ABC', 'rui-submit', ''],
		[
			'keeps the flags of a pattern given with a message',
			{ pattern: { value: /^[a-z]+$/i, message: 'Letters only' } },
			'ABC',
			'rui-submit',
			'',
		],
	])('%s', async (_case, rules, value, outcome, error) => {
		await expect(submitAfterSsr(rules, value)).resolves.toEqual([outcome, error]);
	});

	it('publishes rules onto fieldProvider during SSR prep, stripping the validate function (simulates ensureReady; connectedCallback never runs during SSR)', () => {
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.rules = { required: 'Email is required', validate: () => true };

		runSsrPreparationCallbacks(field);

		const scriptMarkup = field.fieldProvider.renderHydrationScriptTag();
		expect(scriptMarkup).toContain(
			'<script type="application/json" data-hydration data-hydration-type="context" data-hydration-key="fieldProvider">',
		);
		expect(scriptMarkup).toContain('"required":"Email is required"');
		expect(scriptMarkup).not.toContain('validate');
	});

	it('publishes a hydrated pattern to consumers as a RegExp', async () => {
		const serverField = document.createElement('rui-field') as RuiFieldElement;
		serverField.rules = { pattern: { value: /^[a-z]+$/i, message: 'Letters only' } };
		runSsrPreparationCallbacks(serverField);

		document.body.innerHTML = `<rui-field>${serverField.fieldProvider.renderHydrationScriptTag()}<input name="code" data-rui-control /></rui-field>`;
		await flushRender();

		const field = document.querySelector('rui-field') as RuiFieldElement;
		expect(field.fieldProvider.getContext()?.rules?.pattern).toEqual({
			value: /^[a-z]+$/i,
			message: 'Letters only',
		});

		document.body.innerHTML = '';
	});

	it('gives a control that connects with the field a RegExp from its first fieldContext delivery', async () => {
		const serverField = document.createElement('rui-field') as RuiFieldElement;
		serverField.rules = { pattern: /^[a-z]+$/i };
		runSsrPreparationCallbacks(serverField);
		patternsRead.length = 0;

		document.body.innerHTML = `<rui-field>${serverField.fieldProvider.renderHydrationScriptTag()}<x-pattern-reader></x-pattern-reader></rui-field>`;
		await flushRender();

		expect(patternsRead).not.toHaveLength(0);
		expect(patternsRead.filter((pattern) => !(pattern instanceof RegExp))).toEqual([]);

		document.body.innerHTML = '';
	});

	it.each([
		['before the field synced', false],
		['after the field synced', true],
	])('takes its rules from a hydration script the parser adds %s', async (_case, syncFirst) => {
		const serverField = document.createElement('rui-field') as RuiFieldElement;
		serverField.rules = { required: true, pattern: /^[a-z]+$/i };
		runSsrPreparationCallbacks(serverField);
		patternsRead.length = 0;

		const field = document.createElement('rui-field') as RuiFieldElement;
		field.setAttribute('data-radiant-ssr', '');
		document.body.append(field);
		if (syncFirst) {
			await flushRender();
		}
		const script = serverField.fieldProvider.renderHydrationScriptTag()!;
		field.insertAdjacentHTML('beforeend', `<input name="code" data-rui-control />${script}`);
		field.append(document.createElement('x-pattern-reader'));
		await flushRender();

		expect(patternsRead).not.toHaveLength(0);
		expect(patternsRead.filter((pattern) => !(pattern instanceof RegExp))).toEqual([]);
		expect(field.querySelector('input')!.getAttribute('aria-required')).toBe('true');
		expect(field.fieldProvider.getContext().rules?.pattern).toEqual(/^[a-z]+$/i);

		document.body.innerHTML = '';
	});

	it('takes its rules from a hydration script whose text the parser adds in two parts', async () => {
		const serverField = document.createElement('rui-field') as RuiFieldElement;
		serverField.rules = { required: true };
		runSsrPreparationCallbacks(serverField);
		const template = document.createElement('template');
		template.innerHTML = serverField.fieldProvider.renderHydrationScriptTag()!;
		const script = template.content.firstElementChild!;
		const text = script.textContent!;
		script.textContent = text.slice(0, 10);

		const field = document.createElement('rui-field') as RuiFieldElement;
		field.setAttribute('data-radiant-ssr', '');
		document.body.append(field);
		await flushRender();
		field.insertAdjacentHTML('beforeend', '<input name="code" data-rui-control />');
		field.append(script);
		await flushRender();
		(script.firstChild as Text).appendData(text.slice(10));
		await flushRender();

		expect(field.querySelector('input')!.getAttribute('aria-required')).toBe('true');

		document.body.innerHTML = '';
	});

	it('recovers rules from an SSR-authored hydration script, without any rules prop ever set client-side', async () => {
		document.body.innerHTML =
			'<rui-field>' +
			'<script type="application/json" data-hydration data-hydration-type="context" data-hydration-key="fieldProvider">' +
			'{"name":"email","controlId":"","descriptionId":"","errorId":"","invalid":false,"required":false,"rules":{"required":"Email is required"}}' +
			'</script>' +
			'<input name="email" data-rui-control type="email" />' +
			'</rui-field>';

		await customElements.whenDefined('rui-field');
		await flushRender();
		await new Promise<void>((resolve) => queueMicrotask(() => queueMicrotask(resolve)));

		const field = document.querySelector('rui-field') as RuiFieldElement;
		expect(field.rules).toBeFalsy();

		const input = field.querySelector(`input[${RUI_FIELD_MANAGED_ATTR}]`) as HTMLInputElement;
		expect(input).not.toBeNull();
		expect(input.getAttribute('aria-required')).toBe('true');

		document.body.innerHTML = '';
	});
});

describe('RuiField default value of server markup', () => {
	it('seeds its control from `data-default-value` when no `defaultValue` is set', async () => {
		document.body.innerHTML =
			'<rui-form><form data-ref="form" novalidate>' +
			'<rui-field data-default-value="&quot;kept&quot;"><input name="code" data-rui-control /></rui-field>' +
			'</form></rui-form>';

		await flushRender();

		expect(document.querySelector('input')!.value).toBe('kept');
		document.body.innerHTML = '';
	});

	it('keeps a `null` set as `defaultValue` over `data-default-value`', async () => {
		const field = document.createElement('rui-field') as RuiFieldElement;
		field.defaultValue = null;
		field.setAttribute('data-default-value', '"ignored"');
		field.innerHTML = '<input name="code" data-rui-control />';
		const form = document.createElement('rui-form');
		form.innerHTML = '<form data-ref="form" novalidate></form>';
		form.firstElementChild!.append(field);
		document.body.append(form);

		await flushRender();

		expect(field.querySelector('input')!.value).toBe('');
		document.body.innerHTML = '';
	});
});
