import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import type { RbIntroProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbQuestion = {
	question: JsxRenderable;
	answer: JsxRenderable;
	/** Starts open. */
	open?: boolean;
	/** Makes the question an address, such as `#refunds`. */
	id?: string;
};

export type RbQuestionsProps = RbRootProps &
	Partial<Omit<RbIntroProps, 'align'>> & {
		/** In the order they appear. Without any, the block renders nothing. */
		questions: RbQuestion[];
		/** Closes the open answer when another opens: a name no other group on the page has. */
		exclusiveName?: string;
	};

/**
 * Questions that open to their answers. Native, so they need no script, and find in page opens the right one.
 *
 * @cssclass rb-questions - Root (`<section>`).
 * @cssclass rb-questions__inner - Heading and questions.
 * @cssclass rb-questions__items - Questions.
 * @cssclass rb-questions__item - Question and answer (`<details>`).
 * @cssclass rb-questions__question - Question (`<summary>`).
 * @cssclass rb-questions__answer - Answer.
 *
 * @cssprop --rb-questions-measure - Widest text. Default: `48rem`.
 */
export function RbQuestions({
	questions,
	exclusiveName,
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbQuestionsProps) {
	if (questions.length === 0) return null;
	return (
		<section {...props} class={cx('rb-questions', className)}>
			<div class="rb-questions__inner">
				<Intro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />
				<div class="rb-questions__items">
					{questions.map(({ question, answer, open, id }) => (
						<details class="rb-questions__item" id={id} name={exclusiveName} open={open}>
							<summary class="rb-questions__question">{question}</summary>
							<div class="rb-questions__answer">{answer}</div>
						</details>
					))}
				</div>
			</div>
		</section>
	);
}
