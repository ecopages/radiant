import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/button/styles.css';
import './site-header.css';
import {
	RbSiteHeader,
	RbSiteHeaderActions,
	RbSiteHeaderBrand,
	RbSiteHeaderLink,
	RbSiteHeaderLinks,
	RbSiteHeaderNav,
} from './site-header';

const meta = {
	title: 'Blocks/Site Header',
	component: RbSiteHeader,
	args: {
		brand: <a href="#home">Ada Moretti</a>,
		linksLabel: 'Main',
		links: [
			{ label: 'Writing', href: '#writing', current: true },
			{ label: 'Projects', href: '#projects' },
			{ label: 'About', href: '#about' },
		],
	},
} satisfies Meta<typeof RbSiteHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithActions: Story = {
	args: {
		brand: <a href="#home">Kiln</a>,
		links: [
			{ label: 'Classes', href: '#classes' },
			{ label: 'Open hours', href: '#hours' },
			{ label: 'Prices', href: '#prices' },
			{ label: 'Journal', href: '#journal' },
			{ label: 'Visit', href: '#visit' },
		],
		actions: (
			<RuiButton href="#book" size="sm">
				Book
			</RuiButton>
		),
	},
};

export const BrandOnly: Story = { args: { links: [] } };

export const Composed: Story = {
	args: {
		brand: undefined,
		linksLabel: undefined,
		links: undefined,
		actions: undefined,
		children: [
			<RbSiteHeaderBrand>
				<a href="#home">Kiln</a>
			</RbSiteHeaderBrand>,
			<RbSiteHeaderActions>
				<RuiButton href="#book" size="sm">
					Book
				</RuiButton>
			</RbSiteHeaderActions>,
			<RbSiteHeaderNav aria-label="Main">
				<RbSiteHeaderLinks>
					<RbSiteHeaderLink href="#classes" label="Classes" />
					<RbSiteHeaderLink href="#visit" label="Visit" />
				</RbSiteHeaderLinks>
			</RbSiteHeaderNav>,
		],
	},
};
