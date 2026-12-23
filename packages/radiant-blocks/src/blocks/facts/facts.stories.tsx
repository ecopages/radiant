import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import './facts.css';
import { RbFact, RbFactGroup, RbFactGroupTitle, RbFactList, RbFactName, RbFactValue, RbFacts } from './facts';

const meta = {
	title: 'Blocks/Facts',
	component: RbFacts,
	args: {
		groups: [
			{
				facts: [
					{ name: 'When', value: <time datetime="2026-03-12T18:30">Thursday 12 March, 18:30</time> },
					{ name: 'Where', value: 'The studio by the canal' },
					{ name: 'Price', value: '45 euro, clay included' },
					{ name: 'Bring', value: ['Short nails', 'Clothes that can get dirty'] },
				],
			},
		],
	},
} satisfies Meta<typeof RbFacts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Event: Story = {};

export const WhatIUse: Story = {
	args: {
		title: 'What I use',
		description: 'Asked for often enough to write down.',
		groups: [
			{
				title: 'Bench',
				facts: [
					{ name: 'Saw', value: 'A Japanese pull saw, resharpened twice' },
					{ name: 'Glue', value: 'Hide glue, because it comes apart again' },
				],
			},
			{ title: 'Desk', facts: [{ name: 'Keyboard', value: 'The loud one' }] },
		],
	},
};

export const Composed: Story = {
	args: {
		groups: undefined,
		children: [
			<RbFactGroup>
				<RbFactGroupTitle>Bench</RbFactGroupTitle>
				<p>Sharpened every spring.</p>
				<RbFactList>
					<RbFact>
						<RbFactName>Saw</RbFactName>
						<RbFactValue>A Japanese pull saw</RbFactValue>
					</RbFact>
					<RbFact>
						<RbFactName>Glue</RbFactName>
						<RbFactValue>Hide glue, because it comes apart again</RbFactValue>
					</RbFact>
				</RbFactList>
			</RbFactGroup>,
		],
	},
};
