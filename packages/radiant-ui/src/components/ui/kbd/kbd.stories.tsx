import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiKbd, RuiKbdGroup } from './kbd';

const meta = {
	title: 'Components/Kbd',
	component: RuiKbd,
	parameters: { radiant: { cssImports: ['./kbd.css'] } },
	args: { children: 'Esc' },
} satisfies Meta<typeof RuiKbd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Combination: Story = {
	render: () => (
		<p>
			Press{' '}
			<RuiKbdGroup>
				<RuiKbd>Ctrl</RuiKbd>
				<RuiKbd>K</RuiKbd>
			</RuiKbdGroup>{' '}
			to search.
		</p>
	),
};
