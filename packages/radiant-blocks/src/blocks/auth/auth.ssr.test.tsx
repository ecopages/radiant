import { renderToString } from '@ecopages/jsx/server';
import { describe, expect, it } from 'vitest';
import { RbAuth, RbAuthField } from './auth';

describe('RbAuth on the server', () => {
	it('never writes a password into the page, whatever it is given', () => {
		const field = renderToString(
			<RbAuthField
				id="p"
				name="password"
				type="password"
				label="Password"
				value="hunter2"
				defaultValue="hunter2"
			/>,
		);
		const screen = renderToString(
			<RbAuth
				title="Sign up"
				password={{
					action: '/sign-up',
					emailLabel: 'Email',
					passwordLabel: 'Password',
					confirmLabel: 'Again',
					submitLabel: 'Create account',
					newPassword: true,
					values: { email: 'sam@example.com', password: 'hunter2' } as { email: string },
				}}
			/>,
		);

		expect(field).toContain('type="password"');
		expect(field).not.toContain('hunter2');
		expect(screen).toContain('value="sam@example.com"');
		expect(screen).not.toContain('hunter2');
	});
});
