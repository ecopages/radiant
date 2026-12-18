import { describe, expect, it, vi } from 'vitest';

/**
 * Imports the built package (`dist/`): the field upgrades server markup before the control modules run, so each
 * control's adapter has to arrive with the module that defines it.
 *
 * @remarks Run `pnpm run build:files` first; `test:all` does it through `build:storybook-deps`.
 */
describe('a field that upgrades before its control modules run', () => {
	it('seeds each control from the form once its entry loads, and submits what the control holds', async () => {
		document.body.innerHTML = `
			<rui-form data-default-values='{"volume":[70],"wifi":true}'>
				<form data-ref="form">
					<rui-field><rui-slider name="volume" value="20"></rui-slider></rui-field>
					<rui-field>
						<rui-switch name="wifi">
							<input type="checkbox" data-ref="input" data-rui-control name="wifi">
						</rui-switch>
					</rui-field>
				</form>
			</rui-form>`;
		const form = document.querySelector('form')!;
		const submitted = vi.fn();
		document.querySelector('rui-form')!.addEventListener('rui-submit', (event) => {
			submitted((event as CustomEvent<{ values: unknown }>).detail.values);
		});

		await import('../../dist/components/ui/field/index.js');
		await import('../../dist/components/ui/form/index.js');
		expect(customElements.get('rui-slider')).toBeUndefined();

		await import('../../dist/components/ui/slider/index.js');
		await import('../../dist/components/ui/switch/index.js');
		const slider = document.querySelector('rui-slider') as HTMLElement & { value: number[] };
		const input = form.querySelector('input[type="checkbox"]') as HTMLInputElement;

		await vi.waitFor(() => {
			expect(slider.value).toEqual([70]);
			expect(input.checked).toBe(true);
		});

		input.click();
		form.requestSubmit();

		await vi.waitFor(() => expect(submitted).toHaveBeenCalledWith({ volume: [70], wifi: false }));
		document.body.replaceChildren();
	});
});
