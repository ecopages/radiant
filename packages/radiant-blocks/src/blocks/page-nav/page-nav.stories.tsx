import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/item/styles.css';
import '@ecopages/radiant-ui/pagination/styles.css';
import '@ecopages/radiant-ui/primitives.css';
import './page-nav.css';
import {
	RbPageNav,
	RbPageNavGap,
	RbPageNavNext,
	RbPageNavPage,
	RbPageNavPages,
	RbPageNavPrevious,
	RbPageNavStep,
} from './page-nav';

const meta = {
	title: 'Blocks/PageNav',
	component: RbPageNav,
	args: {
		label: 'More from the journal',
		previousLabel: 'Previous',
		nextLabel: 'Next',
		previous: { href: '#glazes', title: 'Glazes that forgive a shaky hand' },
		next: { href: '#kiln', title: 'What the kiln log taught me' },
	},
} satisfies Meta<typeof RbPageNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neighbours: Story = {};

export const Numbered: Story = {
	args: {
		label: 'Pages of the catalog',
		previous: undefined,
		next: undefined,
		page: 5,
		pageCount: 20,
		getHref: (page) => `#page-${page}`,
		pageLabel: (page) => `Page ${page}`,
	},
};

export const FirstPage: Story = {
	args: {
		label: 'Older letters',
		previous: undefined,
		next: undefined,
		previousLabel: 'Newer',
		nextLabel: 'Older',
		page: 1,
		pageCount: 3,
		getHref: (page) => `#letters-${page}`,
	},
};

export const Composed: Story = {
	args: {
		previousLabel: undefined,
		nextLabel: undefined,
		previous: undefined,
		next: undefined,
		children: [
			<RbPageNavNext href="#kiln" label="Next">
				What the kiln log taught me
			</RbPageNavNext>,
			<RbPageNavPrevious href="#glazes" label="Previous">
				Glazes that forgive a shaky hand
			</RbPageNavPrevious>,
			<RbPageNavPages>
				<RbPageNavStep direction="previous" href="#part-1">
					Previous part
				</RbPageNavStep>
				<RbPageNavPage href="#part-1">1</RbPageNavPage>
				<RbPageNavPage href="#part-2" current>
					2
				</RbPageNavPage>
				<RbPageNavGap />
				<RbPageNavPage href="#part-9">9</RbPageNavPage>
			</RbPageNavPages>,
		],
	},
};
