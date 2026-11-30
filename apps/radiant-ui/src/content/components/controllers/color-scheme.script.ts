import { ColorSchemeController } from '@ecopages/radiant-ui/controllers';
import { COLOR_SCHEME_PREFERENCES } from '@ecopages/radiant-ui/helpers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const box = root.querySelector<HTMLElement>('[data-box]')!;
	const status = root.querySelector('[data-status]')!;
	const buttons = [...box.querySelectorAll('button')];

	const scheme = new ColorSchemeController({
		storageKey: 'radiant-ui-docs:example-color-scheme',
		getTarget: () => box,
		apply: (resolved) => {
			const { value } = scheme.get();
			for (const button of buttons) {
				button.setAttribute('aria-pressed', String(button.value === value));
			}
			status.textContent = `Chose ${value}, showing ${resolved}`;
		},
	});
	scheme.attach();

	const listeners = new AbortController();
	for (const button of buttons) {
		button.addEventListener(
			'click',
			() => {
				const value = COLOR_SCHEME_PREFERENCES.find((preference) => preference === button.value);
				if (value) {
					scheme.set(value);
				}
			},
			{ signal: listeners.signal },
		);
	}
	return () => {
		listeners.abort();
		scheme.destroy();
	};
}

mountExample('color-scheme', mount);
