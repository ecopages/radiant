import { HoldController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const button = root.querySelector('button')!;
	const status = root.querySelector('[data-status]')!;

	const hold = new HoldController({
		getTarget: () => button,
		delay: 1000,
		onStart: () => (status.textContent = 'Keep holding'),
		onHold: () => (status.textContent = 'Deleted'),
		onEnd: ({ reason, held }) => {
			if (reason === 'cancel' && !held) {
				status.textContent = 'Canceled';
			}
		},
	});
	hold.attach();

	const listeners = new AbortController();
	button.addEventListener(
		'click',
		(event) => {
			status.textContent = event.detail === 0 ? 'Deleted' : 'Hold the button to delete';
		},
		{ signal: listeners.signal },
	);
	return () => {
		listeners.abort();
		hold.destroy();
	};
}

mountExample('hold', mount);
