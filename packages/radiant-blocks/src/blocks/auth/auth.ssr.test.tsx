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

	it('fills a field from defaultValue, which has no attribute of its own', () => {
		const field = renderToString(<RbAuthField id="n" name="name" label="Name" defaultValue="sam" />);

		expect(field).toContain('value="sam"');
		expect(field).not.toContain('defaultValue');
	});

	it('keeps what the caller says about a field beside its own hint and error', () => {
		const plain = renderToString(
			<RbAuthField id="n" name="name" label="Name" aria-describedby="rules" aria-invalid="true" />,
		);
		const refused = renderToString(
			<RbAuthField id="n" name="name" label="Name" hint="Short" error="Taken" aria-describedby="rules" />,
		);

		expect(plain).toContain('aria-describedby="rules"');
		expect(plain).toContain('aria-invalid="true"');
		expect(refused).toContain('aria-describedby="n-error n-hint rules"');
		expect(refused).toContain('aria-invalid="true"');
	});
});
