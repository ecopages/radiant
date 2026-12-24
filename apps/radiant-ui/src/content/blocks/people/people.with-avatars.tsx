import { RuiAvatar } from '@ecopages/radiant-ui/avatar';
import { RbPeople } from '@ecopages/radiant-blocks/people';

export const PeopleWithAvatars = () => (
	<RbPeople
		title="Who makes this"
		people={[
			{ name: 'Mira', role: 'Design', media: <RuiAvatar alt="" fallback="M" size="lg" /> },
			{ name: 'Jonas', role: 'Engineering', media: <RuiAvatar alt="" fallback="J" size="lg" /> },
			{ name: 'Priya', role: 'Studios', media: <RuiAvatar alt="" fallback="P" size="lg" /> },
		]}
		description="Three people and a kiln."
		align="center"
	/>
);
