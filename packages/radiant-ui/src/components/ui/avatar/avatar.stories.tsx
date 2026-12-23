import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { RuiAvatar } from './avatar';

const meta = {
	title: 'Components/Avatar',
	component: RuiAvatar,
	parameters: { radiant: { cssImports: ['./avatar.css'] } },
} satisfies Meta<typeof RuiAvatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {
	args: {
		alt: 'Jane Doe',
	},
};

export const Sizes: Story = {
	render: () => (
		<div class="flex items-center gap-inline">
			<RuiAvatar size="sm" alt="Ada Lovelace" />
			<RuiAvatar size="md" alt="Grace Hopper" />
			<RuiAvatar size="lg" alt="Alan Turing" />
		</div>
	),
};

export const WithImage: Story = {
	args: {
		src: 'https://avatars.githubusercontent.com/u/9919?v=4',
		alt: 'GitHub',
	},
};

/** The address does not exist, so the initials show. */
export const BrokenImage: Story = {
	args: { src: 'data:image/png;base64,broken', alt: 'Jane Doe' },
};

export const CustomImage: Story = {
	args: {
		alt: 'GitHub',
		image: (
			<img
				src="https://avatars.githubusercontent.com/u/9919?s=40"
				srcset="https://avatars.githubusercontent.com/u/9919?s=80 2x"
				width={40}
				height={40}
				alt=""
			/>
		),
	},
};
