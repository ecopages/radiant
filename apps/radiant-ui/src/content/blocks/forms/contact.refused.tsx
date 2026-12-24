import { RbContact, RbContactField } from '@ecopages/radiant-blocks/contact';

export const ContactRefused = () => (
	<RbContact
		id="repair"
		title="Book a repair"
		titleAs="p"
		action="#book"
		nameLabel="Name"
		emailLabel="Email"
		messageLabel="What is broken?"
		submitLabel="Ask for a time"
		error="Your message was not sent. Check the address."
		values={{ name: 'Sam', email: 'sam@example', message: 'A chair with a loose spindle.' }}
		errors={{ email: 'That address is missing its ending.' }}
		fields={[
			<RbContactField id="repair-phone" name="phone" type="tel" label="Phone (optional)" autocomplete="tel" />,
			<input type="hidden" name="from" value="repair-page" />,
		]}
	/>
);
