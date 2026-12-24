import { createRoot } from '@ecopages/jsx/client';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/breadcrumb/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import { afterEach, describe, expect, it } from 'vitest';
import { page as screen, userEvent } from 'vitest/browser';
import type { JsxRenderable } from '@ecopages/jsx';
import '../../contract/contract.css';
import './page-header.css';
import { RbPageHeader, RbPageHeaderActions, RbPageHeaderIntro } from './page-header';

const trail = [{ label: 'Home', href: '#home' }, { label: 'Journal', href: '#journal' }, { label: 'Glazing' }];
const actions = <RuiButton href="#print">Print</RuiButton>;

describe('RbPageHeader', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(view: JsxRenderable, width = 900) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(view);
		return container;
	}

	const box = (container: Element, selector: string) => container.querySelector(selector)!.getBoundingClientRect();

	it('names the trail, links the steps before the page and announces the last as current', () => {
		const container = mount(<RbPageHeader title="Glazes" trail={trail} trailLabel="You are here" />);
		const nav = screen.getByRole('navigation', { name: 'You are here' }).element();
		expect(Array.from(nav.querySelectorAll('a'), (link) => link.getAttribute('href'))).toEqual([
			'#home',
			'#journal',
		]);
		expect(nav.querySelector('[aria-current="page"]')!.textContent).toBe('Glazing');
		expect(nav.querySelector('li:last-child [aria-current="page"]')).not.toBeNull();
		for (const separator of nav.querySelectorAll('.rui-breadcrumb__separator')) {
			expect(separator.getAttribute('aria-hidden')).toBe('true');
		}
		expect(container.querySelector('h1')!.textContent).toBe('Glazes');
	});

	it('does not link the page to itself when the last step has an address', () => {
		const container = mount(
			<RbPageHeader title="Glazes" trail={[{ label: 'Glazing', href: '#here' }]} trailLabel="Trail" />,
		);
		expect(container.querySelector('a')).toBeNull();
		expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('Glazing');
	});

	it('draws no trail without steps', () => {
		const container = mount(<RbPageHeader title="Glazes" trail={[]} trailLabel="Trail" />);
		expect(container.querySelector('nav')).toBeNull();
	});

	it('wraps a long trail and title in a narrow place, with nothing running out of it', () => {
		const word = 'Unbreakablylongwordwithoutasinglespaceinit';
		const container = mount(
			<RbPageHeader
				title={word}
				trailLabel="Trail"
				trail={[{ label: word, href: '#one' }, { label: 'Two words', href: '#two' }, { label: word }]}
			/>,
			320,
		);
		const root = container.querySelector('section')!;
		expect(root.scrollWidth).toBeLessThanOrEqual(320);
		for (const part of root.querySelectorAll('h1, a, [aria-current]')) {
			const { left, right } = part.getBoundingClientRect();
			expect(right - left, part.textContent!).toBeLessThanOrEqual(321);
		}
	});

	it.each([
		[900, true],
		[320, false],
	])('puts the actions beside the title at %ipx: %s', (width, beside) => {
		const container = mount(<RbPageHeader title="Glazes" actions={actions} />, width);
		const intro = box(container, '.rb-page-header__intro');
		const row = box(container, '.rb-page-header__actions');
		expect(row.top < intro.bottom).toBe(beside);
	});

	it('adds no space for a part that is left out', () => {
		const container = mount(<RbPageHeader title="Glazes" />);
		expect(box(container, 'section').height).toBe(box(container, '.rb-page-header__intro').height);
	});

	it('keeps the parts in the order they are written, with the same space between them', () => {
		const container = mount(
			<RbPageHeader>
				<RbPageHeaderActions>{actions}</RbPageHeaderActions>
				<RbPageHeaderIntro title="Glazes" />
			</RbPageHeader>,
			320,
		);
		const row = box(container, '.rb-page-header__actions');
		const intro = box(container, '.rb-page-header__intro');
		expect(intro.top - row.bottom).toBeCloseTo(16, 0);
	});

	it('goes through the trail and then the actions with the Tab key', async () => {
		mount(<RbPageHeader title="Glazes" trail={trail} trailLabel="Trail" actions={actions} />);
		const reached: (string | null)[] = [];
		for (let stop = 0; stop < 3; stop += 1) {
			await userEvent.tab();
			reached.push(document.activeElement!.textContent);
		}
		expect(reached).toEqual(['Home', 'Journal', 'Print']);
	});
});
