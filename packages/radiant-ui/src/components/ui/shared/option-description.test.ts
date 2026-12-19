import { afterEach, describe, expect, it } from 'vitest';
import { linkOptionDescription } from './option-description';

describe('linkOptionDescription', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	function mount(describedBy = '') {
		document.body.innerHTML = `<label><input type="radio" ${describedBy} /><span id="own" data-option-description>One project</span></label>`;
		const control = document.querySelector('input')!;
		const option = document.querySelector('label')!;
		const description = document.querySelector('[data-option-description]')!;
		return { control, option, description };
	}

	it('drops the reference it added to an authored id once the description is removed', () => {
		const { control, option, description } = mount('aria-describedby="hint"');
		linkOptionDescription(control, option);
		linkOptionDescription(control, option);
		expect(control.getAttribute('aria-describedby')).toBe('hint own');

		description.remove();
		linkOptionDescription(control, option);

		expect(control.getAttribute('aria-describedby')).toBe('hint');
	});

	it('drops the reference it added once the description takes another id', () => {
		const { control, option, description } = mount();
		linkOptionDescription(control, option);

		description.id = 'renamed';
		linkOptionDescription(control, option);

		expect(control.getAttribute('aria-describedby')).toBe('renamed');
	});

	it('drops a reference that came with server markup it linked', () => {
		const { control, option } = mount();
		linkOptionDescription(control, option);
		const served = document.body.innerHTML;
		document.body.innerHTML = served;
		const hydrated = document.querySelector('input')!;

		document.querySelector('[data-option-description]')!.remove();
		linkOptionDescription(hydrated, document.querySelector('label'));

		expect(hydrated.hasAttribute('aria-describedby')).toBe(false);
	});

	it('keeps a reference to the description that the author wrote', () => {
		const { control, option, description } = mount('aria-describedby="own"');
		linkOptionDescription(control, option);

		description.remove();
		linkOptionDescription(control, option);

		expect(control.getAttribute('aria-describedby')).toBe('own');
	});

	it('keeps an authored reference that only shares the prefix of a generated id', () => {
		const { control, option, description } = mount('aria-describedby="rui-option-description-help"');
		linkOptionDescription(control, option);
		expect(control.getAttribute('aria-describedby')).toBe('rui-option-description-help own');

		description.remove();
		linkOptionDescription(control, option);

		expect(control.getAttribute('aria-describedby')).toBe('rui-option-description-help');
	});
});
