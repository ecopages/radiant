import { ModalController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const panel = root.querySelector<HTMLElement>('[data-panel]')!;
	const modal = new ModalController({ getSurface: () => panel, onEscape: () => close() });

	function close(): void {
		panel.hidden = true;
		modal.destroy();
	}

	root.querySelector('[data-open]')!.addEventListener('click', () => {
		panel.hidden = false;
		modal.attach();
	});
	root.querySelector('[data-close]')!.addEventListener('click', close);
	return close;
}

mountExample('modal', mount);
