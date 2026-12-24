import {
	RbLinkList,
	RbLinkListIntro,
	RbLinkListItem,
	RbLinkListItems,
	RbLinkListLink,
	RbLinkListNote,
	RbLinkListText,
} from '@ecopages/radiant-blocks/link-list';

export const LinkListComposed = () => (
	<RbLinkList>
		<RbLinkListIntro title="Find me elsewhere" />
		<RbLinkListItems>
			<RbLinkListItem>
				<RbLinkListText>
					<RbLinkListLink href="#newsletter" label="Newsletter" />
					<RbLinkListNote>One letter a month.</RbLinkListNote>
				</RbLinkListText>
			</RbLinkListItem>
			<RbLinkListItem>
				<RbLinkListText>
					<RbLinkListLink href="#feed" label="Feed" />
				</RbLinkListText>
			</RbLinkListItem>
		</RbLinkListItems>
		<p>Letters are answered too.</p>
	</RbLinkList>
);
