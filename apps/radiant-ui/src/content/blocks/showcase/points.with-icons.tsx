import { RuiIconCalendar, RuiIconCheck, RuiIconSearch } from '@ecopages/radiant-ui/icons';
import { RbPoints } from '@ecopages/radiant-blocks/points';

export const PointsWithIcons = () => (
	<RbPoints
		title="For studios"
		points={[
			{ title: 'Bookings', text: 'By the wheel and by the hour.', media: <RuiIconCalendar /> },
			{ title: 'Members', text: 'Find anyone in two letters.', media: <RuiIconSearch /> },
			{ title: 'Firings', text: 'Know what is done, and whose it is.', media: <RuiIconCheck /> },
		]}
		align="center"
	/>
);
