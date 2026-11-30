import { VirtualizerController, type VirtualRange } from '@ecopages/radiant-ui/controllers';
import { mountExample } from '../../../components/primitive-example/mount-example';
import { LINE_COUNT, LINE_ESTIMATE, lineText } from './virtual-list.data';

export function mount(root: HTMLElement): () => void {
	const scroller = root.querySelector<HTMLElement>('[data-scroller]')!;
	const spacer = root.querySelector<HTMLElement>('[data-spacer]')!;
	const list = spacer.querySelector('ul')!;
	const form = root.querySelector('form')!;
	const input = form.querySelector('input')!;
	const status = root.querySelector('[data-status]')!;

	const render = ({ items, total }: VirtualRange) => {
		spacer.style.height = `${total}px`;
		const rows = items.map(({ index, start }) => {
			const row = document.createElement('li');
			row.textContent = lineText(index);
			row.setAttribute('aria-setsize', String(LINE_COUNT));
			row.setAttribute('aria-posinset', String(index + 1));
			row.style.transform = `translateY(${start}px)`;
			return row;
		});
		list.replaceChildren(...rows);
		rows.forEach((row, position) => virtualizer.measure(items[position]!.index, row));
		status.textContent = `${rows.length} of ${LINE_COUNT.toLocaleString('en')} lines in the page`;
	};

	const virtualizer = new VirtualizerController({
		getScroller: () => scroller,
		getCount: () => LINE_COUNT,
		estimate: () => LINE_ESTIMATE,
		onRange: render,
		findable: { text: lineText, getLayer: () => root.querySelector<HTMLElement>('[data-findable]')! },
	});
	virtualizer.attach();

	const goToLine = (event: SubmitEvent) => {
		event.preventDefault();
		virtualizer.scrollToIndex(input.valueAsNumber - 1, { align: 'start' });
	};
	form.addEventListener('submit', goToLine);

	return () => {
		form.removeEventListener('submit', goToLine);
		virtualizer.destroy();
	};
}

mountExample('virtual-list', mount);
