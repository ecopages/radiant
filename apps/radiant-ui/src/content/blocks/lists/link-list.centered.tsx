import { RbLinkList } from '@ecopages/radiant-blocks/link-list';

export const LinkListCentered = () => (
	<RbLinkList
		title="Find me elsewhere"
		links={[
			{
				label: 'Photos',
				href: 'https://example.com/photos',
				rel: 'me',
				note: 'Mostly chairs, before and after.',
			},
			{ label: 'Newsletter', href: '#newsletter', note: 'One letter a month.' },
			{ label: 'Feed', href: '#feed' },
		]}
		align="center"
	/>
);
