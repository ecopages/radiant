import { RbContact } from '@ecopages/radiant-blocks/contact';

export const ContactExample = () => (
	<RbContact
		title="Write to the studio"
		titleAs="p"
		description="Questions about a class, a commission or a visit."
		action="#send"
		nameLabel="Name"
		emailLabel="Email"
		messageLabel="Message"
		submitLabel="Send message"
		note="We answer within a few days."
	/>
);
