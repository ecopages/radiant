import { PreferenceController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

const DENSITIES = ['compact', 'comfortable', 'spacious'] as const;

export function mount(root: HTMLElement): () => void {
	const box = root.querySelector<HTMLElement>('[data-box]')!;
	const buttons = [...root.querySelectorAll('button')];

	const density = new PreferenceController({
		values: DENSITIES,
		defaultValue: 'comfortable',
		storageKey: 'radiant-ui-docs:example-density',
		attribute: 'data-density',
		getTarget: () => box,
		onApply: (value) => {
			box.textContent = `data-density="${value}"`;
			for (const button of buttons) {
				button.setAttribute('aria-pressed', String(button.value === value));
			}
		},
	});
	density.attach();

	const listeners = new AbortController();
	for (const button of buttons) {
		button.addEventListener(
			'click',
			() => {
				const value = DENSITIES.find((candidate) => candidate === button.value);
				if (value) {
					density.set(value);
				}
			},
			{ signal: listeners.signal },
		);
	}
	return () => {
		listeners.abort();
		density.destroy();
	};
}

mountExample('preference', mount);
