import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import { expect, userEvent } from 'storybook/test';
import { RuiButton, type RuiButtonSize, type RuiButtonVariant } from './button';
import { isStaticSsrPreview } from '@/lib/storybook-ssr';

type ButtonStoryArgs = {
	variant?: RuiButtonVariant;
	size?: RuiButtonSize;
	disabled?: boolean;
	children?: string;
	toggle?: boolean;
};

/**
 * Presentational native `<button>` wrapper. No custom element — `variant` and
 * `size` only map to CSS classes. Sizes are `none` (inline `link`), Small (`sm`),
 * Default (`md`) and Large (`lg`). The `square` modifier makes any control
 * size square; control sizes set their own type scale.
 *
 * @see https://www.w3.org/WAI/ARIA/apg/patterns/button/
 */
const meta = {
	title: 'Components/Button',
	component: RuiButton,
	parameters: { radiant: { cssImports: ['./button.css'] } },
	args: {
		variant: 'filled',
		size: 'md',
		disabled: false,
		children: 'Button',
	},
} satisfies Meta<ButtonStoryArgs>;

export default meta;
type Story = StoryObj<ButtonStoryArgs>;

export const Variants: Story = {
	render: () => (
		<div class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center gap-3">
				<RuiButton variant="filled">Filled</RuiButton>
				<RuiButton variant="outline">Outline</RuiButton>
				<RuiButton variant="ghost">Ghost</RuiButton>
				<RuiButton variant="link" size="none">
					Link
				</RuiButton>
				<RuiButton variant="destructive">Destructive</RuiButton>
			</div>
			<div class="flex flex-wrap items-center gap-3">
				<RuiButton variant="link" size="none" href="/docs">
					Link with href
				</RuiButton>
				<span class="text-on-surface">
					Inline copy with a{' '}
					<RuiButton variant="link" size="none" href="/docs">
						navigation link
					</RuiButton>
					.
				</span>
			</div>
			<div class="flex items-center gap-3">
				<RuiButton size="sm">Small</RuiButton>
				<RuiButton size="md">Default</RuiButton>
				<RuiButton size="lg">Large</RuiButton>
				<RuiButton size="sm" square aria-label="Add item">
					<svg
						viewBox="0 0 24 24"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						aria-hidden="true"
					>
						<path d="M12 5v14M5 12h14" />
					</svg>
				</RuiButton>
				<RuiButton disabled>Disabled</RuiButton>
			</div>
		</div>
	),
};

export const Toggle: Story = {
	args: { toggle: true, children: 'Toggle bold' },
	play: async ({ canvasElement, step }) => {
		if (isStaticSsrPreview(canvasElement)) return;
		const button = canvasElement.querySelector('button') as HTMLButtonElement;

		await step('initial state is not pressed', async () => {
			await expect(button).toHaveAttribute('aria-pressed', 'false');
		});

		await step('click toggles aria-pressed', async () => {
			await userEvent.click(button);
			await expect(button).toHaveAttribute('aria-pressed', 'true');
			await userEvent.click(button);
			await expect(button).toHaveAttribute('aria-pressed', 'false');
		});
	},
};

export const Link: Story = {
	render: () => (
		<div class="flex flex-col items-start gap-3">
			<RuiButton href="/docs" variant="filled">
				Filled link
			</RuiButton>
			<RuiButton href="/docs" variant="link" size="none">
				Link-styled navigation
			</RuiButton>
		</div>
	),
};

/**
 * `Toggle`, rendered on the server and hydrated, so its play function runs against server markup.
 *
 * @remarks A regression story for `@ecopages/storybook-radiant-vite` under `@storybook/addon-vitest`, kept out of the
 * sidebar and docs: catalog stories stay render-mode agnostic.
 */
export const ToggleServerRendered: Story = {
	...Toggle,
	tags: ['!dev', '!autodocs'],
	parameters: { radiant: { renderMode: 'ssr-hydrate' } },
};
