import {
	RbPeople,
	RbPeopleIntro,
	RbPeopleItems,
	RbPerson,
	RbPersonLink,
	RbPersonLinks,
	RbPersonName,
	RbPersonRole,
} from '@ecopages/radiant-blocks/people';

export const PeopleComposed = () => (
	<RbPeople>
		<RbPeopleIntro title="Speakers" />
		<RbPeopleItems>
			<RbPerson>
				<RbPersonName>Ada Moretti</RbPersonName>
				<RbPersonRole>Repairs furniture</RbPersonRole>
				<p>Speaks on the second day.</p>
				<RbPersonLinks>
					<RbPersonLink href="#ada" label="Website" />
				</RbPersonLinks>
			</RbPerson>
			<RbPerson>
				<RbPersonName>To be announced</RbPersonName>
				<RbPersonRole>Closing talk</RbPersonRole>
			</RbPerson>
		</RbPeopleItems>
	</RbPeople>
);
