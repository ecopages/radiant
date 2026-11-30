import { RovingController, SelectionController } from '@ecopages/radiant-ui/controllers';
import { selectAllState } from '@ecopages/radiant-ui/helpers';
import { mountExample } from '../../../components/primitive-example/mount-example';

export function mount(root: HTMLElement): () => void {
	const list = root.querySelector<HTMLElement>('[role="listbox"]')!;
	const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
	const all = root.querySelector<HTMLInputElement>('[data-select-all]')!;
	const status = root.querySelector('[data-status]')!;
	const valueOf = (option: HTMLElement) => option.dataset.value!;
	let value: string[] = [];

	const render = () => {
		for (const option of options) {
			option.setAttribute('aria-selected', String(value.includes(valueOf(option))));
		}
		const state = selectAllState(options.map(valueOf), value);
		all.checked = state === true;
		all.indeterminate = state === 'mixed';
		status.textContent = value.length > 0 ? `Selected: ${value.join(', ')}` : 'Nothing selected';
	};

	const selection = new SelectionController({
		getItems: () => options,
		getValue: () => value,
		getMode: () => 'multiple',
		getValueOf: valueOf,
		getTarget: () => list,
		onChange: (values) => {
			value = values;
			render();
		},
	});
	const roving = new RovingController({
		getItems: () => options,
		getTarget: () => list,
		orientation: 'vertical',
		onMove: (option, event) => selection.move(option, event),
	});
	selection.attach();
	roving.attach();
	roving.sync();

	const listeners = new AbortController();
	const { signal } = listeners;
	list.addEventListener(
		'click',
		(event) => {
			const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
			if (option) {
				selection.click(option, event);
				option.focus();
			}
		},
		{ signal },
	);
	list.addEventListener(
		'keydown',
		(event) => {
			const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
			if (option && (event.key === 'Enter' || event.key === ' ')) {
				event.preventDefault();
				selection.activate(option);
			}
		},
		{ signal },
	);
	all.addEventListener('change', () => (all.checked ? selection.selectAll() : selection.clear()), { signal });
	return () => {
		listeners.abort();
		roving.destroy();
		selection.destroy();
	};
}

mountExample('selection', mount);
