import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAvatar } from '../avatar/avatar';
import { RuiButton } from '../button/button';
import {
	RuiItem,
	RuiItemActions,
	RuiItemContent,
	RuiItemDescription,
	RuiItemGroup,
	RuiItemMedia,
	RuiItemTitle,
	type RuiItemVariant,
} from './item';

const meta = {
	title: 'Components/Item',
	component: RuiItem,
	parameters: { radiant: { cssImports: ['./item.css', '../button/button.css', '../avatar/avatar.css'] } },
} satisfies Meta<typeof RuiItem>;

export default meta;
type Story = StoryObj<typeof meta>;

const people = [
	['Ada Lovelace', 'Can edit and publish'],
	['Grace Hopper', 'Can edit'],
	['Katherine Johnson', 'Can comment'],
];

const Members = ({ variant, divided }: { variant?: RuiItemVariant; divided?: boolean }) => (
	<RuiItemGroup divided={divided} class="max-w-lg" aria-label="Members">
		{people.map(([name, access]) => (
			<RuiItem as="li" variant={variant}>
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
);

export const Default: Story = { render: () => <Members divided /> };

export const Variants: Story = {
	render: () => (
		<div class="grid gap-stack">
			<Members />
			<Members variant="outlined" />
			<Members variant="filled" />
		</div>
	),
};

export const Interactive: Story = {
	render: () => (
		<RuiItemGroup class="max-w-lg">
			{['Notes on a small garden', 'Repairing a wooden chair'].map((title) => (
				<RuiItem as="li" interactive>
					<RuiItemContent>
						<RuiItemTitle>
							<a href="#post">{title}</a>
						</RuiItemTitle>
						<RuiItemDescription>Four minutes to read.</RuiItemDescription>
					</RuiItemContent>
				</RuiItem>
			))}
		</RuiItemGroup>
	),
};
