import { RuiStepper, type RuiStepperOrientation } from '@ecopages/radiant-ui/stepper';
import { docsStory, type DocsMeta, type DocsStory } from '@/lib/docs-stories';

export type StepperArgs = { current: number; orientation: RuiStepperOrientation };

const steps = [
	{ label: 'Account', description: 'Your name and email', href: '#usage' },
	{ label: 'Address', description: 'Where we deliver' },
	{ label: 'Payment', description: 'Card or bank transfer' },
];

export const meta = {
	args: { current: 1, orientation: 'horizontal' },
	argTypes: {
		current: { control: { type: 'number' } },
		orientation: {
			control: { type: 'select' },
			options: ['horizontal', 'vertical'] as const satisfies readonly RuiStepperOrientation[],
		},
	},
	render: (args) => (
		<div style="inline-size: 100%">
			<RuiStepper aria-label="Checkout" steps={steps} current={args.current} orientation={args.orientation} />
		</div>
	),
} satisfies DocsMeta<StepperArgs>;

type Story = DocsStory<StepperArgs>;

export const Default: Story = docsStory(meta, { parameters: { docs: { id: 'stepper/default' } } });

export const Vertical: Story = docsStory(meta, {
	args: { orientation: 'vertical' },
	parameters: { docs: { id: 'stepper/vertical' } },
});
