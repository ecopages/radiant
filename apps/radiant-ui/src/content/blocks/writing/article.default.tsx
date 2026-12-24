import { RbArticle } from '@ecopages/radiant-blocks/article';
import { RbProse } from '@ecopages/radiant-blocks/prose';
import { Picture } from '../picture';

export const ArticleExample = () => (
	<RbArticle
		titleAs="h2"
		title="What a kiln teaches about waiting"
		description="Opening the door an hour early costs a week of work. I have done it twice."
		details={[<time datetime="2026-03-14">14 March 2026</time>, 'Four minutes to read']}
		media={<Picture label="A kiln with its door closed" ratio="21 / 9" />}
		body={
			<RbProse>
				<p>
					The dial says it is done. The room says it is not: you can still feel the heat from the doorway. So
					you make tea, and you do not look at the clock.
				</p>
				<h2>The first time</h2>
				<p>I was sure. The glaze cracked with a sound like ice on a lake, one piece after another.</p>
			</RbProse>
		}
	/>
);
