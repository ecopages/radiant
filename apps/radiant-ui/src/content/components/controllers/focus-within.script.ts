import { FocusWithinController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const card = root.querySelector<HTMLElement>('[data-box]')!;
	const status = root.querySelector('[data-status]')!;

	const focus = new FocusWithinController({
		getRoot: () => card,
		onEnter: () => {
			status.textContent = 'Focus is inside';
		},
		onLeave: () => {
			status.textContent = 'Focus is outside';
		},
	});
	focus.attach();
	return () => focus.destroy();
}

mountExample('focus-within', mount);
