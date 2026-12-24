import type { JsxRenderable } from '@ecopages/jsx';
import { cx } from '@ecopages/radiant-ui/cx';
import { RuiDetails, RuiDetailsPanel, RuiDetailsSummary } from '@ecopages/radiant-ui/details';
import type { RbIntroPartProps, RbIntroProps, RbPartProps, RbRootProps } from '../../lib/block-props';
import { Intro } from '../../lib/intro';

export type RbQuestionData = {
	question: JsxRenderable;
	answer: JsxRenderable;
	/** Starts open. */
	open?: boolean;
	/** Makes the question an address, such as `#refunds`. */
	id?: string;
};

/** The preset: the whole block from its props. */
export type RbQuestionsPresetProps = Partial<Omit<RbIntroProps, 'align'>> & {
	/** In the order they appear. Without any, the block renders nothing. */
	questions: RbQuestionData[];
	/** Closes the open answer when another opens: a name no other group on the page has. */
	exclusiveName?: string;
	children?: never;
};

/** The composed form: the parts, written out. */
export type RbQuestionsComposedProps = {
	/** `RbQuestionsIntro` and `RbQuestionsItems`, or anything else between them. */
	children: JsxRenderable;
	questions?: never;
	exclusiveName?: never;
	title?: never;
	titleAs?: never;
	eyebrow?: never;
	description?: never;
};

export type RbQuestionsProps = RbRootProps & (RbQuestionsPresetProps | RbQuestionsComposedProps);

/**
 * Questions that open to their answers. Each is a `RuiDetails`, so they need no script, and find in page opens the
 * right one.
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
	children,
	questions,
	exclusiveName,
	title,
	titleAs,
	eyebrow,
	description,
	class: className,
	...props
}: RbQuestionsProps) {
	if (!children && !questions?.length) return null;
	return (
		<section {...props} class={cx('rb-questions', className)}>
			<div class="rb-questions__inner">
				{children ?? [
					<RbQuestionsIntro title={title} titleAs={titleAs} eyebrow={eyebrow} description={description} />,
					<RbQuestionsItems>
						{questions!.map(({ question, answer, open, id }) => (
							<RbQuestion id={id} name={exclusiveName} open={open}>
								<RbQuestionSummary>{question}</RbQuestionSummary>
								<RbQuestionAnswer>{answer}</RbQuestionAnswer>
							</RbQuestion>
						))}
					</RbQuestionsItems>,
				]}
			</div>
		</section>
	);
}

/** The heading over the questions, or nothing when it has no part of one. */
export function RbQuestionsIntro(props: Omit<RbIntroPartProps, 'align'>) {
	return <Intro {...props} />;
}

/** The questions. Holds `RbQuestion` parts. */
export function RbQuestionsItems({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <div {...props} class={cx('rb-questions__items', className)} />;
}

/**
 * One question and its answer, as a `<details>`. Give several the same `name` to close the open one when another opens.
 */
export function RbQuestion({
	class: className,
	...props
}: RbPartProps<HTMLDetailsElement> & { open?: boolean; name?: string }) {
	return <RuiDetails {...props} class={cx('rb-questions__item', className)} />;
}

export function RbQuestionSummary({ class: className, ...props }: RbPartProps) {
	return <RuiDetailsSummary iconPosition="end" {...props} class={cx('rb-questions__question', className)} />;
}

export function RbQuestionAnswer({ class: className, ...props }: RbPartProps<HTMLDivElement>) {
	return <RuiDetailsPanel {...props} class={cx('rb-questions__answer', className)} />;
}
