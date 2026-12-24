import { RbAuth } from '@ecopages/radiant-blocks/auth';

export const AuthSignUp = () => (
	<RbAuth
		title="Create your account"
		titleAs="p"
		error="Nothing was saved. Check the fields below."
		password={{
			id: 'docs-sign-up',
			action: '#sign-up',
			nameLabel: 'Name',
			emailLabel: 'Email',
			passwordLabel: 'Password',
			passwordHint: 'At least 8 characters.',
			newPassword: true,
			minLength: 8,
			submitLabel: 'Create account',
			values: { name: 'Sam', email: 'sam@example.com' },
			errors: { email: 'An account already uses that address.' },
			children: <input type="hidden" name="csrf" value="your-token" />,
		}}
		footer={
			<p>
				Already have an account? <a href="#sign-in">Sign in</a>
			</p>
		}
	/>
);
