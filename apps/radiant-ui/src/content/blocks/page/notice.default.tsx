import { RbNotice } from '@ecopages/radiant-blocks/notice';

export const NoticeExample = () => (
	<RbNotice
		text="The workshop is closed until 20 March. Letters are still answered."
		action={<a href="#letters">Write one</a>}
	/>
);
