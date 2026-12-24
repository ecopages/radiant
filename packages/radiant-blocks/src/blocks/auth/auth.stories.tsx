import type { Meta, StoryObj } from '@ecopages/storybook-radiant-vite';
import '@ecopages/radiant-ui/alert/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/field/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/input/styles.css';
import '@ecopages/radiant-ui/label/styles.css';
import '@ecopages/radiant-ui/one-time-code/styles.css';
import '@ecopages/radiant-ui/separator/styles.css';
import './auth.css';
import {
	RbAuth,
	RbAuthDivider,
	RbAuthField,
	RbAuthFooter,
	RbAuthForm,
	RbAuthIntro,
	RbAuthMessage,
	RbAuthProvider,
	RbAuthSubmit,
} from './auth';

const meta = {
	title: 'Blocks/Auth',
	component: RbAuth,
	args: {
		title: 'Sign in',
		password: {
			action: '#sign-in',
			emailLabel: 'Email',
			passwordLabel: 'Password',
			submitLabel: 'Sign in',
			children: <a href="#forgot">Forgot your password?</a>,
		},
		dividerLabel: 'or',
		emailLink: { action: '#link', emailLabel: 'Email for a sign-in link', submitLabel: 'Email me a link' },
		providers: [{ action: '#github', label: 'Continue with GitHub' }],
		passkey: { label: 'Sign in with a passkey' },
		footer: (
			<p>
				New here? <a href="#sign-up">Create an account</a>
			</p>
		),
	},
} satisfies Meta<typeof RbAuth>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignIn: Story = {};

const alone = { dividerLabel: undefined, emailLink: undefined, providers: undefined, passkey: undefined };

export const SignUp: Story = {
	args: {
		...alone,
		title: 'Create your account',
		error: 'An account already uses that address.',
		password: {
			action: '#sign-up',
			nameLabel: 'Name',
			emailLabel: 'Email',
			passwordLabel: 'Password',
			passwordHint: 'At least 8 characters.',
			newPassword: true,
			minLength: 8,
			maxLength: 128,
			submitLabel: 'Create account',
			values: { name: 'Sam', email: 'sam@example.com' },
			errors: { email: 'Use another address, or sign in.' },
		},
		footer: (
			<p>
				Already have an account? <a href="#sign-in">Sign in</a>
			</p>
		),
	},
};

export const ForgotPassword: Story = {
	args: {
		...alone,
		title: 'Forgot your password?',
		description: 'We send a link that lets you choose a new one.',
		password: undefined,
		emailLink: { action: '#forgot', emailLabel: 'Email', submitLabel: 'Send the link' },
		footer: (
			<p>
				<a href="#sign-in">Back to sign in</a>
			</p>
		),
	},
};

export const ResetPassword: Story = {
	args: {
		...alone,
		title: 'Choose a new password',
		password: {
			action: '#reset',
			passwordLabel: 'New password',
			confirmLabel: 'New password again',
			newPassword: true,
			minLength: 8,
			account: 'sam@example.com',
			submitLabel: 'Save password',
		},
		footer: undefined,
	},
};

export const CheckYourEmail: Story = {
	args: {
		...alone,
		title: 'Check your email',
		success: 'We sent a link to sam@example.com. It works for ten minutes.',
		password: undefined,
		footer: (
			<p>
				<a href="#again">Send it again</a>
			</p>
		),
	},
};

export const Code: Story = {
	args: {
		...alone,
		title: 'Enter your code',
		description: 'It is in the message we just sent.',
		password: undefined,
		code: { action: '#code', codeLabel: 'Code', submitLabel: 'Continue', error: 'That code has expired.' },
		footer: undefined,
	},
};

export const Composed: Story = {
	args: {
		...alone,
		title: undefined,
		password: undefined,
		footer: undefined,
		children: [
			<RbAuthIntro title="Team sign in" description="Use the address your team knows." />,
			<RbAuthMessage tone="info">Sessions end after a day.</RbAuthMessage>,
			<RbAuthProvider href="#sso" label="Continue with single sign-on" />,
			<RbAuthDivider />,
			<RbAuthForm action="#invite">
				<input type="hidden" name="csrf" value="token" />
				<RbAuthField id="invite-code" name="invite" label="Invitation code" autocomplete="off" required />
				<RbAuthSubmit>Join with an invitation</RbAuthSubmit>
			</RbAuthForm>,
			<RbAuthFooter>
				<a href="#help">Need help?</a>
			</RbAuthFooter>,
		],
	},
};
