import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RbContactField } from './contact';

describe('RbContactField on the server', () => {
	it('never writes a password into the page, whatever it is given', () => {
		const field = renderToString(
			<RbContactField
				id="p"
				name="password"
				type="password"
				label="Password"
				value="hunter2"
				defaultValue="hunter2"
			/>,
		);

		expect(field).toContain('type="password"');
		expect(field).not.toContain('hunter2');
	});

	it.each([false, true])('fills a field from defaultValue, with multiline %s', (multiline) => {
		const field = renderToString(
			<RbContactField id="n" name="note" label="Note" defaultValue="Hello" multiline={multiline} />,
		);

		expect(field).toContain(multiline ? 'Hello</textarea>' : 'value="Hello"');
		expect(field).not.toContain('defaultValue');
	});

	it.each([false, true])('keeps the ids of the caller beside its own, with multiline %s', (multiline) => {
		const field = renderToString(
			<RbContactField
				id="n"
				name="note"
				label="Note"
				hint="Short"
				aria-describedby="rules"
				multiline={multiline}
			/>,
		);

		expect(field).toContain('aria-describedby="n-hint rules"');
	});
});
