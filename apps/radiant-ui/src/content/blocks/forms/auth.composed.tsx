import {
	RbAuth,
	RbAuthDivider,
	RbAuthField,
	RbAuthFooter,
	RbAuthForm,
	RbAuthIntro,
	RbAuthProvider,
	RbAuthSubmit,
} from '@ecopages/radiant-blocks/auth';

export const AuthComposed = () => (
	<RbAuth>
		<RbAuthIntro title="Team sign in" titleAs="p" description="Use the address your team knows." />
		<RbAuthProvider href="#sso" label="Continue with single sign-on" />
		<RbAuthDivider label="or" />
		<RbAuthForm action="#invite">
			<RbAuthField id="docs-invite" name="invite" label="Invitation code" autocomplete="off" required />
			<RbAuthSubmit>Join with an invitation</RbAuthSubmit>
		</RbAuthForm>
		<RbAuthFooter>
			<a href="#help">Need help?</a>
		</RbAuthFooter>
	</RbAuth>
);
