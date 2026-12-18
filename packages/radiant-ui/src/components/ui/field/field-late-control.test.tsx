import { afterEach, describe, expect, it } from 'vitest';
import { RuiForm } from '../form/form.script';
import { RuiField } from './field.script';
void RuiForm;
void RuiField;

async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))));
}

describe('a field around a control whose entry loads after it', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('keeps what it wrote and what the visitor picked through the upgrade', async () => {
		const host = document.createElement('div');
		host.innerHTML = `<rui-form data-default-values='{"wifi":false,"plan":"pro","topics":["tips"]}'>
			<form data-ref="form" novalidate>
				<rui-field>
					<rui-switch name="wifi" checked><input type="checkbox" data-ref="input" data-rui-control name="wifi" checked></rui-switch>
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
							<rui-checkbox value="news"><input type="checkbox" data-ref="input" data-rui-control value="news"></rui-checkbox>
							<rui-checkbox value="tips"><input type="checkbox" data-ref="input" data-rui-control value="tips"></rui-checkbox>
						</div>
					</rui-checkbox-group>
				</rui-field>
			</form>
		</rui-form>`;
		const submissions: unknown[] = [];
		host.addEventListener('rui-submit', (event) => submissions.push((event as CustomEvent).detail.values));
		const input = (selector: string) => host.querySelector<HTMLInputElement>(selector)!;
		document.body.append(host);
		await settled();
		input('input[value="news"]').click();

		expect(input('rui-switch input').checked).toBe(false);
		expect(input('input[value="pro"]').checked).toBe(true);
		expect(customElements.get('rui-switch')).toBeUndefined();

		await import('../switch/switch.script');
		await import('../radio-group/radio-group.script');
		await import('../checkbox/checkbox.script');
		await import('../checkbox-group/checkbox-group.script');
		await settled();
		host.querySelector('form')!.requestSubmit();
		await settled();

		expect(input('rui-switch input').checked).toBe(false);
		expect(input('input[value="pro"]').checked).toBe(true);
		expect(input('input[value="news"]').checked).toBe(true);
		expect(submissions).toEqual([{ wifi: false, plan: 'pro', topics: ['news', 'tips'] }]);
	});
});
