import { RbNotice, RbNoticeAction, RbNoticeText } from '@ecopages/radiant-blocks/notice';

export const NoticeComposed = () => (
	<RbNotice>
		<RbNoticeText>The workshop is closed until 20 March.</RbNoticeText>
		<RbNoticeAction>
			<a href="#letters">Write a letter</a>
		</RbNoticeAction>
		<RbNoticeAction>
			<a href="#hours">See the hours</a>
		</RbNoticeAction>
	</RbNotice>
);
