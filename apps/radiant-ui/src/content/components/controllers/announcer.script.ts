import { AnnouncerController, MutationController } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const status = root.querySelector('[data-status]')!;
	const listeners = new AbortController();
	let heard = 0;

	const announcer = new AnnouncerController({ getContainer: () => root });
	announcer.prepare();

	const regions = new MutationController({
		getTarget: () => root,
		options: { childList: true, subtree: true },
		onMutate: (records) => {
			for (const { target } of records) {
				if (target instanceof HTMLElement && target.hasAttribute('aria-live') && target.textContent) {
					heard += 1;
					status.textContent = `${heard}. ${target.getAttribute('aria-live')}: ${target.textContent}`;
				}
			}
		},
	});
	regions.attach();

	const { signal } = listeners;
	root.querySelector('[data-save]')!.addEventListener('click', () => announcer.announce('Saved'), { signal });
	root.querySelector('[data-sync]')!.addEventListener(
		'click',
		() => {
			announcer.announce('Saved');
			announcer.announce('Synced');
		},
		{ signal },
	);
	root.querySelector('[data-delete]')!.addEventListener(
		'click',
		() => announcer.announce('Item deleted', { assertive: true }),
		{ signal },
	);
	return () => {
		listeners.abort();
		regions.destroy();
		announcer.destroy();
	};
}

mountExample('announcer', mount);
