import { createRoot } from '@ecopages/jsx';
import { expect, it } from 'vitest';
import { RuiTextarea } from './textarea';

it('preserves edits until the authored value changes', () => {
	const container = document.createElement('div');
	const root = createRoot(container);
	root.render(<RuiTextarea value={'\nInitial'} />);
	const textarea = container.querySelector('textarea');
	if (!textarea) throw new Error('RuiTextarea did not render a textarea');

	expect(textarea.value).toBe('\nInitial');
	textarea.value = 'Edited';
	root.render(<RuiTextarea value={'\nInitial'} />);
	expect(textarea.value).toBe('Edited');

	root.render(<RuiTextarea value="Updated" />);
	expect(container.querySelector('textarea')).toBe(textarea);
	expect(textarea.value).toBe('Updated');
	expect(textarea.defaultValue).toBe('Updated');
});

it('keeps the native default when no value or children are authored', () => {
	const container = document.createElement('div');
	const root = createRoot(container);
	root.render(<RuiTextarea rows={2} />);
	const textarea = container.querySelector('textarea');
	if (!textarea) throw new Error('RuiTextarea did not render a textarea');
	textarea.defaultValue = 'Set by the form';

	root.render(<RuiTextarea rows={4} />);

	expect(textarea.rows).toBe(4);
	expect(textarea.value).toBe('Set by the form');
});
