import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import './logos.css';
import { RbLogos } from './logos';

/** A made-up mark of the given proportions. */
function Mark({ width }: { width: number }) {
	return (
		<svg viewBox={`0 0 ${width} 24`} fill="currentColor" aria-hidden="true">
			<circle cx="12" cy="12" r="11" />
			{width > 24 ? <rect x="30" y="6" width={width - 30} height="12" rx="3" /> : null}
		</svg>
	);
}

const meta = {
	title: 'Blocks/Logos',
	component: RbLogos,
	args: {
		label: 'Written about in',
		logos: [
			{ name: 'The Slow Paper', media: <Mark width={120} />, ratio: 5 },
			{ name: 'Wood & Wire', media: <Mark width={24} /> },
			{ name: 'Atelier', media: <Mark width={72} />, ratio: 3 },
		],
	},
	argTypes: { align: { control: 'inline-radio', options: ['start', 'center'] } },
} satisfies Meta<typeof RbLogos>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Press: Story = {};

export const Clients: Story = {
	args: {
		label: 'Studios that book with us',
		align: 'center',
		logos: [
			{ name: 'Kiln', media: <Mark width={24} />, href: '#kiln' },
			{ name: 'Terra', media: <Mark width={96} />, ratio: 4, href: '#terra' },
			{ name: 'Mud Club', media: <Mark width={72} />, ratio: 3, href: '#mud-club' },
			{ name: 'Forma', media: <Mark width={48} />, ratio: 2, href: '#forma' },
		],
	},
};
