import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RbContact,
	RbContactActions,
	RbContactField,
	RbContactForm,
	RbContactIntro,
	RbContactNote,
} from '@ecopages/radiant-blocks/contact';

export const ContactComposed = () => (
	<RbContact>
		<RbContactIntro title="Join the list" titleAs="p" />
		<RbContactForm action="#join">
			<RbContactField
				id="docs-join-email"
				name="email"
				type="email"
				label="Email"
				autocomplete="email"
				required
			/>
			<RbContactField
				id="docs-join-reason"
				name="reason"
				label="What would you like to make?"
				hint="A line is enough."
				multiline
			/>
			<RbContactActions>
				<RuiButton type="submit">Join</RuiButton>
			</RbContactActions>
			<RbContactNote>One letter a month.</RbContactNote>
		</RbContactForm>
	</RbContact>
);
