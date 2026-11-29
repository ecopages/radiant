import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { ContextProvider } from '@ecopages/radiant/context';
import Controls from './controls';
import { DocsControlsElement } from './controls.script';
import type { docsStoryContext } from '@/lib/docs-stories/story-context';
import type { DocsMetaAny, DocsStoryAny } from '@/lib/docs-stories';

function story(): DocsStoryAny {
	return { args: {}, parameters: { docs: { id: 'controls-test' } } } as DocsStoryAny;
}

describe('component docs controls', () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('omits the controls component when the story has no control definitions', () => {
		const result = Controls({ of: story(), meta: {} as DocsMetaAny });

		expect(result).toBeNull();
	});

	it('renders the controls component when a story has controls', () => {
		const result = Controls({
			of: story(),
			meta: { argTypes: { disabled: { control: { type: 'boolean' } } } } as DocsMetaAny,
		});

		expect(result).not.toBeNull();
	});

	it('sets a number arg from the number its control commits', async () => {
		const controls = document.createElement('radiant-docs-controls') as DocsControlsElement;
		let context = { storyId: 'controls-test', args: { step: 2 } as Record<string, unknown>, renderRevision: 0 };
		controls.story = {
			getContext: () => context,
			setContext: (next: typeof context) => {
				context = next;
			},
		} as unknown as ContextProvider<typeof docsStoryContext>;
		controls.innerHTML =
			'<rui-number-field data-docs-arg="step"><input data-number-field-input type="number" value="2" /></rui-number-field>';
		document.body.append(controls);
		await customElements.whenDefined('rui-number-field');
		const input = controls.querySelector('input') as HTMLInputElement;

		await userEvent.clear(input);
		await userEvent.type(input, '5');
		expect(context.args.step).toBe(2);
		await userEvent.tab();

		expect(context.args.step).toBe(5);
	});
});
