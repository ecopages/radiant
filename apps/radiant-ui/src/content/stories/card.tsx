import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiCard,
	RuiCardActions,
	RuiCardContent,
	RuiCardDescription,
	RuiCardFooter,
	RuiCardHeader,
	RuiCardMedia,
	RuiCardTitle,
	type RuiCardVariant,
} from '@ecopages/radiant-ui/card';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type CardArgs = {
	variant: RuiCardVariant;
	title: string;
	description: string;
};

export const meta = {
	args: { variant: 'outlined', title: 'Weekly report', description: 'Sent every Monday to 12 people.' },
	argTypes: {
		variant: {
			control: { type: 'select' },
			options: ['outlined', 'filled', 'elevated'] as const satisfies readonly RuiCardVariant[],
		},
		title: { control: { type: 'text' } },
		description: { control: { type: 'text' } },
	},
	render: (args) => (
		<RuiCard variant={args.variant} style="inline-size: min(100%, 24rem)">
			<RuiCardHeader>
				<RuiCardTitle>{args.title}</RuiCardTitle>
				<RuiCardDescription>{args.description}</RuiCardDescription>
				<RuiCardActions>
					<RuiButton size="sm" variant="outline">
						Edit
					</RuiButton>
				</RuiCardActions>
			</RuiCardHeader>
			<RuiCardContent>Visits, sign-ups and the pages people left from.</RuiCardContent>
			<RuiCardFooter>
				<RuiButton size="sm">Send now</RuiButton>
			</RuiCardFooter>
		</RuiCard>
	),
} satisfies DocsMeta<CardArgs>;

type Story = DocsStory<CardArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'card/default' } } });

export const Linked: Story = docsStory(meta, {
	parameters: { docs: { id: 'card/linked' } },
	render: () => (
		<RuiCard as="article" interactive style="inline-size: min(100%, 20rem)">
			<RuiCardMedia>
				<div style="aspect-ratio: 16 / 9; background: var(--primary-container)" />
			</RuiCardMedia>
			<RuiCardHeader>
				<RuiCardTitle>
					<a href="#a-card-that-is-a-link">Notes on a small garden</a>
				</RuiCardTitle>
				<RuiCardDescription>What grew, what did not, and what I would plant again.</RuiCardDescription>
			</RuiCardHeader>
		</RuiCard>
	),
});
