import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiButton } from '../button/button';
import {
	RuiCard,
	RuiCardActions,
	RuiCardContent,
	RuiCardDescription,
	RuiCardFooter,
	RuiCardHeader,
	RuiCardMedia,
	RuiCardTitle,
	type RuiCardProps,
} from './card';

const meta = {
	title: 'Components/Card',
	component: RuiCard,
	parameters: { radiant: { cssImports: ['./card.css', '../button/button.css', '../headline/headline.css'] } },
} satisfies Meta<typeof RuiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const Picture = () => <div class="aspect-video bg-primary-container" />;

const Plan = (props: RuiCardProps) => (
	<RuiCard {...props} class="max-w-sm">
		<RuiCardHeader>
			<RuiCardTitle>Weekly report</RuiCardTitle>
			<RuiCardDescription>Sent every Monday to 12 people.</RuiCardDescription>
			<RuiCardActions>
				<RuiButton size="sm" variant="outline">
					Edit
				</RuiButton>
			</RuiCardActions>
		</RuiCardHeader>
		<RuiCardContent>Visits, sign-ups and the pages people left from.</RuiCardContent>
		<RuiCardFooter>
			<RuiButton size="sm">Send now</RuiButton>
			<RuiButton size="sm" variant="outline">
				Pause
			</RuiButton>
		</RuiCardFooter>
	</RuiCard>
);

export const Default: Story = { render: () => <Plan /> };

export const Variants: Story = {
	render: () => (
		<div class="grid gap-stack sm:grid-cols-3">
			<Plan variant="outlined" />
			<Plan variant="filled" />
			<Plan variant="elevated" />
		</div>
	),
};

export const Interactive: Story = {
	render: () => (
		<ul class="m-0 grid list-none gap-stack p-0 sm:grid-cols-2" role="list">
			{['Notes on a small garden', 'Repairing a wooden chair, step by step'].map((title) => (
				<RuiCard as="li" interactive>
					<RuiCardMedia>
						<Picture />
					</RuiCardMedia>
					<RuiCardHeader>
						<RuiCardTitle as="h2">
							<a href="#post">{title}</a>
						</RuiCardTitle>
						<RuiCardDescription>Four minutes to read.</RuiCardDescription>
					</RuiCardHeader>
					<RuiCardFooter>
						<a href="#tag">Home</a>
					</RuiCardFooter>
				</RuiCard>
			))}
		</ul>
	),
};
