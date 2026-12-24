import { RbAuth } from '@ecopages/radiant-blocks/auth';

export const AuthExample = () => (
	<RbAuth
		title="Sign in"
		titleAs="p"
		password={{
			id: 'docs-sign-in',
			action: '#sign-in',
			emailLabel: 'Email',
			passwordLabel: 'Password',
			submitLabel: 'Sign in',
			children: <a href="#forgot">Forgot your password?</a>,
		}}
		dividerLabel="or"
		emailLink={{
			id: 'docs-sign-in-link',
			action: '#link',
			emailLabel: 'Email for a sign-in link',
			submitLabel: 'Email me a link',
		}}
		providers={[{ action: '#github', label: 'Continue with GitHub' }]}
		footer={
			<p>
				New here? <a href="#sign-up">Create an account</a>
			</p>
		}
	/>
);
