import { mountExample } from '../../../components/primitive-example/mount-example';
import { DeferredContentController } from '@ecopages/radiant-ui/controllers';

export function mount(root: HTMLElement): () => void {
	const part = root.querySelector<HTMLElement>('[data-part]')!;
	const status = root.querySelector('[data-status]')!;

	const content = new DeferredContentController({
		getTarget: () => part,
		estimate: () => 48,
		margin: '100px',
		onChange: (built) => {
			part.textContent = built ? 'An expensive part' : '';
			status.textContent = built ? 'Built' : 'Not built';
		},
	});
	content.attach();

	root.querySelector('button')!.addEventListener('click', () => {
		content.build();
		part.scrollIntoView({ block: 'nearest' });
	});
	return () => content.destroy();
}

mountExample('deferred-content', mount);
