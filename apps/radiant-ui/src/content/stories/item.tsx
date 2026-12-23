import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiItem,
	RuiItemActions,
	RuiItemContent,
	RuiItemDescription,
	RuiItemGroup,
	RuiItemMedia,
	RuiItemTitle,
	type RuiItemVariant,
} from '@ecopages/radiant-ui/item';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type ItemArgs = { variant: RuiItemVariant; divided: boolean };

const people = [
	['Ada Lovelace', 'Can edit and publish'],
	['Grace Hopper', 'Can edit'],
	['Katherine Johnson', 'Can comment'],
];

export const meta = {
	args: { variant: 'plain', divided: true },
	argTypes: {
		variant: {
			control: { type: 'select' },
			options: ['plain', 'outlined', 'filled'] as const satisfies readonly RuiItemVariant[],
		},
		divided: { control: { type: 'boolean' } },
	},
	render: (args) => (
		<RuiItemGroup divided={args.divided} aria-label="Members" style="inline-size: min(100%, 30rem)">
			{people.map(([name, access]) => (
				<RuiItem as="li" variant={args.variant}>
					<RuiItemMedia>
						<RuiAvatar alt="" fallback={name.slice(0, 1)} />
					</RuiItemMedia>
					<RuiItemContent>
						<RuiItemTitle>{name}</RuiItemTitle>
						<RuiItemDescription>{access}</RuiItemDescription>
					</RuiItemContent>
					<RuiItemActions>
						<RuiButton size="sm" variant="outline" aria-label={`Remove ${name}`}>
							Remove
						</RuiButton>
					</RuiItemActions>
				</RuiItem>
			))}
		</RuiItemGroup>
	),
} satisfies DocsMeta<ItemArgs>;

type Story = DocsStory<ItemArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'item/default' } } });

export const Linked: Story = docsStory(meta, {
	parameters: { docs: { id: 'item/linked' } },
	render: () => (
		<RuiItemGroup aria-label="Posts" style="inline-size: min(100%, 30rem)">
			{['Notes on a small garden', 'Repairing a wooden chair'].map((title) => (
				<RuiItem as="li" interactive>
					<RuiItemContent>
						<RuiItemTitle>
							<a href="#a-row-that-is-a-link">{title}</a>
						</RuiItemTitle>
						<RuiItemDescription>Four minutes to read.</RuiItemDescription>
					</RuiItemContent>
				</RuiItem>
			))}
		</RuiItemGroup>
	),
});
