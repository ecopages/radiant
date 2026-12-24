import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import {
	RuiBreadcrumbItem,
	RuiBreadcrumbLink,
	RuiBreadcrumbPage,
	RuiBreadcrumbSeparator,
} from '@ecopages/radiant-ui/breadcrumb/view';
import { RuiButton } from '@ecopages/radiant-ui/button';
import '@ecopages/radiant-ui/breadcrumb/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './page-header.css';
import {
	RbPageHeader,
	RbPageHeaderActions,
	RbPageHeaderDetail,
	RbPageHeaderDetails,
	RbPageHeaderIntro,
	RbPageHeaderTrail,
} from './page-header';

const meta = {
	title: 'Blocks/PageHeader',
	component: RbPageHeader,
	args: {
		trailLabel: 'Breadcrumb',
		trail: [{ label: 'Home', href: '#home' }, { label: 'Journal', href: '#journal' }, { label: 'Glazing' }],
		title: 'Glazes that forgive a shaky hand',
		description: 'Three recipes that even out on their own, and one that never will.',
		details: ['Updated 3 March', '6 minutes to read'],
		actions: [
			<RuiButton href="#print">Print the recipes</RuiButton>,
			<RuiButton href="#share" variant="outline">
				Share
			</RuiButton>,
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbPageHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Article: Story = {};

export const DeepAndLong: Story = {
	args: {
		trail: [
			{ label: 'Home', href: '#home' },
			{ label: 'Catalog', href: '#catalog' },
			{ label: 'Furniture', href: '#furniture' },
			{ label: 'Chairs and stools', href: '#chairs' },
			{ label: 'Repairs', href: '#repairs' },
			{ label: 'Spindle-back kitchen chairs' },
		],
		title: 'Spindle-back kitchen chairs, repaired and refinished',
		description: undefined,
		details: undefined,
		actions: <RuiButton href="#book">Book a repair</RuiButton>,
	},
};

export const Centered: Story = {
	args: {
		trail: undefined,
		trailLabel: undefined,
		eyebrow: 'Studio',
		title: 'Opening hours',
		description: 'We keep the door open late on Thursdays.',
		details: undefined,
		actions: <RuiButton href="#visit">Plan a visit</RuiButton>,
		align: 'center',
	},
};

export const Composed: Story = {
	args: {
		trail: undefined,
		trailLabel: undefined,
		title: undefined,
		description: undefined,
		details: undefined,
		actions: undefined,
		children: [
			<RbPageHeaderTrail label="You are here" separator=">">
				<RuiBreadcrumbItem>
					<RuiBreadcrumbLink href="#classes">Classes</RuiBreadcrumbLink>
				</RuiBreadcrumbItem>
				<RuiBreadcrumbSeparator />
				<RuiBreadcrumbItem>
					<RuiBreadcrumbPage>Evening wheel</RuiBreadcrumbPage>
				</RuiBreadcrumbItem>
			</RbPageHeaderTrail>,
			<RbPageHeaderIntro title="Evening wheel" />,
			<p>Two places are left this term.</p>,
			<RbPageHeaderDetails>
				<RbPageHeaderDetail>Thursdays</RbPageHeaderDetail>
				<RbPageHeaderDetail>Eight weeks</RbPageHeaderDetail>
			</RbPageHeaderDetails>,
			<RbPageHeaderActions>
				<RuiButton href="#join">Join the class</RuiButton>
			</RbPageHeaderActions>,
		],
	},
};
