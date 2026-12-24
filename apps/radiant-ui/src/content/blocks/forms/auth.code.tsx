import { RbAuth } from '@ecopages/radiant-blocks/auth';

export const AuthCode = () => (
	<RbAuth
		title="Check your email"
		titleAs="p"
		success="We sent a code to sam@example.com. It works for ten minutes."
		code={{ id: 'docs-code', action: '#code', codeLabel: 'Code', submitLabel: 'Continue' }}
		footer={
			<p>
				<a href="#again">Send it again</a>
			</p>
		}
	/>
);
