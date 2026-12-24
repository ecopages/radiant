import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from '@ecopages/radiant-ui/details';
import {
	RuiDisclosure,
	RuiDisclosureGroup,
	RuiDisclosurePanel,
	RuiDisclosureTrigger,
} from '@ecopages/radiant-ui/disclosure';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type DisclosureArgs = {
	open: boolean;
	animated: boolean;
	children: string;
};

export const meta = {
	args: {
		open: false,
		animated: false,
		children: 'Shipping details',
	},
	argTypes: {
		open: { control: { type: 'boolean' } },
		animated: { control: { type: 'boolean' } },
		children: { control: { type: 'text' } },
	},
	render: (args) => (
		<RuiDisclosure open={args.open} animated={args.animated} trigger={args.children}>
			Delivered in 3–5 business days.
		</RuiDisclosure>
	),
} satisfies DocsMeta<DisclosureArgs>;

type Story = DocsStory<DisclosureArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'disclosure/default' } } });

export const IconEnd: Story = docsStory(meta, {
	render: () => (
		<RuiDisclosure trigger="Return policy" iconPosition="end">
			Items can be returned within 30 days of delivery.
		</RuiDisclosure>
	),
	parameters: { docs: { id: 'disclosure/icon-end' } },
});

export const Accordion: Story = docsStory(meta, {
	render: () => (
		<RuiDisclosureGroup>
			<RuiDisclosure value="shipping">
				<RuiDisclosureTrigger>Shipping</RuiDisclosureTrigger>
				<RuiDisclosurePanel>Delivered in 3–5 business days.</RuiDisclosurePanel>
			</RuiDisclosure>
			<RuiDisclosure value="returns">
				<RuiDisclosureTrigger>Returns</RuiDisclosureTrigger>
				<RuiDisclosurePanel>Free returns within 30 days.</RuiDisclosurePanel>
			</RuiDisclosure>
			<RuiDisclosure value="support">
				<RuiDisclosureTrigger>Support</RuiDisclosureTrigger>
				<RuiDisclosurePanel>Email support@example.com for help.</RuiDisclosurePanel>
			</RuiDisclosure>
		</RuiDisclosureGroup>
	),
	parameters: { docs: { id: 'disclosure/accordion' } },
});

export const Native: Story = docsStory(meta, {
	render: () => (
		<div>
			<RuiDetails name="faq" open>
				<RuiDetailsSummary iconPosition="end">Shipping</RuiDetailsSummary>
				<RuiDetailsPanel>Delivered in 3–5 business days.</RuiDetailsPanel>
			</RuiDetails>
			<RuiDetails name="faq">
				<RuiDetailsSummary iconPosition="end">Returns</RuiDetailsSummary>
				<RuiDetailsPanel>Free returns within 30 days.</RuiDetailsPanel>
			</RuiDetails>
		</div>
	),
	parameters: { docs: { id: 'disclosure/native' } },
});
