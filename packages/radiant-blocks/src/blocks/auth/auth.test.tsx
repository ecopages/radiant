import { createRoot } from '@ecopages/jsx/client';
import '../../contract/contract.css';
import '@ecopages/radiant-ui/alert/styles.css';
import '@ecopages/radiant-ui/button/styles.css';
import '@ecopages/radiant-ui/field/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '@ecopages/radiant-ui/input/styles.css';
import '@ecopages/radiant-ui/label/styles.css';
import '@ecopages/radiant-ui/one-time-code/styles.css';
import '@ecopages/radiant-ui/separator/styles.css';
import { afterEach, describe, expect, it } from 'vitest';
import { page as screen, userEvent } from 'vitest/browser';
import type { JsxRenderable } from '@ecopages/jsx';
import './auth.css';
import { RbAuth, RbAuthForm, type RbAuthPresetProps } from './auth';

type PasswordScreen = NonNullable<RbAuthPresetProps['password']>;

const signIn: PasswordScreen = {
	action: '/sign-in',
	emailLabel: 'Email',
	passwordLabel: 'Password',
	submitLabel: 'Sign in',
};
const signUp: PasswordScreen = {
	...signIn,
	action: '/sign-up',
	nameLabel: 'Name',
	newPassword: true,
	minLength: 8,
	maxLength: 128,
	submitLabel: 'Create account',
};
const others = {
	dividerLabel: 'or',
	emailLink: { action: '/link', emailLabel: 'Email for a link', submitLabel: 'Email me a link' },
	providers: [{ action: '/github', label: 'Continue with GitHub' }],
};

describe('RbAuth', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(view: JsxRenderable, width = 600) {
		const container = document.createElement('div');
		container.style.inlineSize = `${width}px`;
		document.body.append(container);
		createRoot(container).render(view);
		return container;
	}

	const input = (container: Element, selector: string) => container.querySelector<HTMLInputElement>(selector)!;

	it('sends each way in as its own form, by post, to its own address', () => {
		const container = mount(<RbAuth title="Sign in" password={signIn} {...others} />);
		const forms = Array.from(container.querySelectorAll('form'));

		expect(forms.map((form) => [form.getAttribute('action'), form.method])).toEqual([
			['/sign-in', 'post'],
			['/link', 'post'],
			['/github', 'post'],
		]);
		expect(container.querySelector('form form')).toBeNull();
		for (const form of forms) expect(form.querySelectorAll('button[type="submit"]')).toHaveLength(1);
	});

	it('posts even when a caller asks for get, so nothing typed lands in an address', () => {
		const container = mount(<RbAuthForm action="/x" method="get" />);
		expect(container.querySelector('form')!.method).toBe('post');
	});

	it.each([
		['sign in', signIn, ['username', 'current-password']],
		['sign up', signUp, ['name', 'username', 'new-password']],
		[
			'reset',
			{ ...signIn, emailLabel: undefined, newPassword: true, confirmLabel: 'Again', account: 'sam@example.com' },
			['username', 'new-password', 'new-password'],
		],
	])('gives password managers what they look for on %s', (_, password, expected) => {
		const container = mount(<RbAuth title="Screen" password={password} />);
		expect(Array.from(container.querySelectorAll('input'), (field) => field.getAttribute('autocomplete'))).toEqual(
			expected,
		);
	});

	it('asks for an address to link to as an email, and for a code as a one-time code', () => {
		const container = mount(
			<RbAuth
				title="Screen"
				emailLink={others.emailLink}
				code={{ action: '/code', codeLabel: 'Code', submitLabel: 'Continue' }}
			/>,
		);
		expect(input(container, 'input[name="email"]').autocomplete).toBe('email');
		expect(input(container, 'input[name="code"]').autocomplete).toBe('one-time-code');
		expect(screen.getByRole('textbox', { name: 'Code' }).element()).toBe(input(container, 'input[name="code"]'));
	});

	it('limits the length of a new password only', () => {
		const limited = mount(<RbAuth title="Sign up" password={signUp} />);
		expect(input(limited, 'input[type="password"]').getAttribute('minlength')).toBe('8');
		const recalled = mount(<RbAuth title="Sign in" password={{ ...signIn, minLength: 8, maxLength: 9 }} />);
		expect(input(recalled, 'input[type="password"]').hasAttribute('minlength')).toBe(false);
		expect(input(recalled, 'input[type="password"]').hasAttribute('maxlength')).toBe(false);
	});

	it('fills in the name and address again and never a password', () => {
		const password = { ...signUp, values: { name: 'Sam', email: 'sam@example.com' } };
		const container = mount(<RbAuth title="Sign up" password={password} />);
		expect(input(container, 'input[name="name"]').value).toBe('Sam');
		expect(input(container, 'input[name="email"]').value).toBe('sam@example.com');
		expect(input(container, 'input[name="password"]').value).toBe('');
	});

	it('ties an error and a hint to the field they describe', () => {
		const container = mount(
			<RbAuth
				title="Sign up"
				error="Nothing was saved."
				password={{ ...signUp, passwordHint: 'At least 8.', errors: { password: 'Too short.' } }}
			/>,
		);
		const password = input(container, 'input[name="password"]');

		expect(password.getAttribute('aria-invalid')).toBe('true');
		expect(
			password
				.getAttribute('aria-describedby')!
				.split(' ')
				.map((id) => document.getElementById(id)!.textContent),
		).toEqual(['Too short.', 'At least 8.']);
		expect(input(container, 'input[name="email"]').hasAttribute('aria-invalid')).toBe(false);
		expect(container.querySelector('.rb-auth__message')!.getAttribute('role')).toBe('alert');
	});

	it('announces good news politely', () => {
		mount(<RbAuth title="Check your email" success="A link is on its way." />);
		expect(screen.getByRole('status').element().textContent).toContain('A link is on its way.');
		expect(document.querySelector('form, .rb-auth__divider')).toBeNull();
	});

	it('is checked and sent by the browser alone, with the fields the caller adds', async () => {
		const container = mount(
			<RbAuth
				title="Sign in"
				password={{ ...signIn, children: <input type="hidden" name="csrf" value="t" /> }}
			/>,
		);
		const form = container.querySelector('form')!;
		const sent: [string, FormDataEntryValue][][] = [];
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			sent.push(Array.from(new FormData(form)));
		});

		await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
		expect(sent).toHaveLength(0);

		await userEvent.fill(screen.getByRole('textbox', { name: 'Email' }), 'sam@example.com');
		await userEvent.fill(input(container, 'input[type="password"]'), 'correct horse');
		await userEvent.keyboard('{Enter}');
		expect(sent).toEqual([
			[
				['email', 'sam@example.com'],
				['password', 'correct horse'],
				['csrf', 't'],
			],
		]);
	});

	it('names the account for a password manager on reset without sending it', () => {
		const container = mount(
			<RbAuth
				title="Reset"
				password={{ ...signIn, emailLabel: undefined, newPassword: true, account: 'sam@example.com' }}
			/>,
		);
		const account = input(container, 'input[autocomplete="username"]');

		expect(account.value).toBe('sam@example.com');
		expect(account.getClientRects()).toHaveLength(0);
		expect(Array.from(new FormData(container.querySelector('form')!).keys())).toEqual(['password']);
	});

	it('links to a provider that starts with a get', () => {
		mount(<RbAuth title="Sign in" providers={[{ href: '/sso', label: 'Continue with SSO' }]} />);
		expect(screen.getByRole('link', { name: 'Continue with SSO' }).element().getAttribute('href')).toBe('/sso');
		expect(document.querySelector('form')).toBeNull();
	});

	it('shows no passkey button, and no line over it, without its script', async () => {
		const container = mount(<RbAuth title="Sign in" password={signIn} passkey={{ label: 'Use a passkey' }} />);
		const button = container.querySelector<HTMLButtonElement>('[data-rb-passkey]')!;
		const divider = container.querySelector('.rb-auth__divider')!;

		expect(button.getClientRects()).toHaveLength(0);
		expect(divider.getClientRects()).toHaveLength(0);

		let asked = 0;
		container.addEventListener('rb-auth-passkey', () => asked++);
		await import('../../lib/passkey');

		await expect.poll(() => button.getClientRects().length).toBe(1);
		expect(divider.getClientRects()).toHaveLength(1);
		await userEvent.click(button);
		expect(asked).toBe(1);
	});

	it.each([6, 8])('fits a narrow place, a code of %i characters included', (length) => {
		const container = mount(
			<RbAuth
				title="Unbreakablylongtitlewithoutasinglespaceinit"
				code={{ action: '/code', codeLabel: 'Code', submitLabel: 'Continue', length }}
				providers={[{ action: '/p', label: 'Continue with a provider that has a very long name indeed' }]}
			/>,
			280,
		);
		const root = container.querySelector('section')!;

		expect(root.scrollWidth).toBeLessThanOrEqual(280);
		for (const part of root.querySelectorAll('.rui-one-time-code, button')) {
			expect(part.getBoundingClientRect().width).toBeLessThanOrEqual(281);
		}
		const [first, last] = [
			root.querySelector('[data-code-cell]')!,
			root.querySelector('[data-code-cell]:last-child')!,
		].map((cell) => cell.getBoundingClientRect());
		expect(last.right - first.left).toBeLessThanOrEqual(281);
	});
});
