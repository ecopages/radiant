import { mountExample } from '../../../components/primitive-example/mount-example';
import { IntersectionController } from '@ecopages/radiant-ui/controllers';

export function mount(root: HTMLElement): () => void {
	const row = root.querySelector('[data-row]')!;
	const status = root.querySelector('[data-status]')!;

	const view = new IntersectionController({
		getTargets: () => [row],
		onChange: (intersecting) => (status.textContent = intersecting ? 'In view' : 'Out of view'),
	});
	view.attach();
	return () => view.destroy();
}

mountExample('intersection', mount);
