import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/headline/styles.css';
import './site-footer.css';
import {
	RbSiteFooter,
	RbSiteFooterAbout,
	RbSiteFooterBrand,
	RbSiteFooterGroup,
	RbSiteFooterGroups,
	RbSiteFooterLink,
	RbSiteFooterLinks,
	RbSiteFooterMain,
	RbSiteFooterNote,
	RbSiteFooterTitle,
} from './site-footer';

const meta = {
	title: 'Blocks/Site Footer',
	component: RbSiteFooter,
	args: {
		brand: 'Kiln',
		aside: <p>A pottery studio by the canal. Open every day but Monday.</p>,
		groups: [
			{
				title: 'Learn',
				links: [
					{ label: 'Classes', href: '#classes', current: true },
					{ label: 'Workshops', href: '#workshops' },
					{ label: 'Gift cards', href: '#gifts' },
				],
			},
			{
				title: 'Studio',
				links: [
					{ label: 'Open hours', href: '#hours' },
					{ label: 'Firing service', href: '#firing' },
				],
			},
			{
				title: 'Elsewhere',
				links: [
					{ label: 'Newsletter', href: '#newsletter' },
					{ label: 'Photos', href: 'https://example.com/photos', rel: 'me' },
				],
			},
		],
		note: '2026 Kiln. Made by hand.',
	},
} satisfies Meta<typeof RbSiteFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoteOnly: Story = {
	args: { brand: undefined, aside: undefined, groups: [], note: 'Written and drawn by Ada Moretti.' },
};

export const Composed: Story = {
	args: {
		brand: undefined,
		aside: undefined,
		groups: undefined,
		note: undefined,
		children: [
			<RbSiteFooterMain>
				<RbSiteFooterAbout>
					<RbSiteFooterBrand>Kiln</RbSiteFooterBrand>
					<p>A pottery studio by the canal.</p>
				</RbSiteFooterAbout>
				<RbSiteFooterGroups>
					<RbSiteFooterGroup>
						<RbSiteFooterTitle>Learn</RbSiteFooterTitle>
						<RbSiteFooterLinks>
							<RbSiteFooterLink href="#classes" label="Classes" />
							<RbSiteFooterLink href="#workshops" label="Workshops" />
						</RbSiteFooterLinks>
					</RbSiteFooterGroup>
				</RbSiteFooterGroups>
			</RbSiteFooterMain>,
			<p>Open every day but Monday.</p>,
			<RbSiteFooterNote>2026 Kiln. Made by hand.</RbSiteFooterNote>,
		],
	},
};
