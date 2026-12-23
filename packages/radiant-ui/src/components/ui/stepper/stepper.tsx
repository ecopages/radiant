import type { JsxElementProps, JsxRenderable } from '@ecopages/jsx';
import { cx } from '@/lib/cx';

export type RuiStepperOrientation = 'horizontal' | 'vertical';
export type RuiStepStatus = 'complete' | 'current' | 'upcoming';

export type RuiStep = {
	label: JsxRenderable;
	/** A second line under the label. */
	description?: JsxRenderable;
	/** Makes the label a link, such as back to a finished step. */
	href?: string;
};

export type RuiStepperProps = JsxElementProps<HTMLOListElement> & {
	/** The steps in order. Omit it and pass `RuiStepperItem` children to compose them. */
	steps?: RuiStep[];
	/** Position of the current step in `steps`, from `0`. `steps.length` marks all of them complete. Default: `0`. */
	current?: number;
	/** Default: `horizontal`, which becomes vertical where the steps do not fit. */
	orientation?: RuiStepperOrientation;
	/** Hidden text after the label of a complete step. Default: `Completed`. */
	completeText?: string;
};

function statusAt(index: number, current: number): RuiStepStatus {
	if (index === current) {
		return 'current';
	}
	return index < current ? 'complete' : 'upcoming';
}

/**
 * The steps of a process, with the current one marked.
 *
 * @remarks
 * It shows where the user is and moves nothing: render it again with another `current`. A complete step shows a check
 * mark and says so in hidden text, so the state does not depend on color.
 *
 * @cssclass rui-stepper-root - Container the layout is measured in.
 * @cssclass rui-stepper - Ordered list.
 * @cssclass rui-stepper--horizontal - Steps in a row, or in a column in a container under 32rem.
 * @cssclass rui-stepper--vertical - Steps in a column.
 *
 * @cssprop --rui-stepper-marker-size - Diameter of the marker. Default: `2rem`.
 * @cssprop --rui-stepper-color - Marker and line of complete and current steps. Default: `--primary`.
 * @cssprop --rui-stepper-on-color - Text on a complete marker. Default: `--on-primary`.
 * @cssprop --rui-stepper-line-color - Marker border and line of the other steps. Default: `--border`.
 */
export function RuiStepper({
	steps,
	current = 0,
	orientation = 'horizontal',
	completeText,
	children,
	class: className,
	...props
}: RuiStepperProps) {
	return (
		<div class="rui-stepper-root">
			<ol {...props} role="list" class={cx('rui-stepper', `rui-stepper--${orientation}`, className)}>
				{steps?.map(({ label, description, href }, index) => (
					<RuiStepperItem
						status={statusAt(index, current)}
						description={description}
						href={href}
						completeText={completeText}
					>
						{label}
					</RuiStepperItem>
				)) ?? children}
			</ol>
		</div>
	);
}

export type RuiStepperItemProps = JsxElementProps<HTMLLIElement> &
	Omit<RuiStep, 'label'> & {
		/** Default: `upcoming`. */
		status?: RuiStepStatus;
		/** Hidden text after the label of a complete step. Default: `Completed`. */
		completeText?: string;
	};

/**
 * One step. The current one carries `aria-current="step"`.
 *
 * @cssclass rui-stepper__item - Step.
 * @cssclass rui-stepper__item--complete - Finished step.
 * @cssclass rui-stepper__item--current - Current step.
 * @cssclass rui-stepper__item--upcoming - Step still to come.
 * @cssclass rui-stepper__marker - Number or check mark.
 * @cssclass rui-stepper__text - Label and description.
 * @cssclass rui-stepper__label - Label.
 * @cssclass rui-stepper__status - Hidden text of a complete step.
 * @cssclass rui-stepper__description - Second line.
 */
export function RuiStepperItem({
	status = 'upcoming',
	description,
	href,
	completeText = 'Completed',
	children,
	class: className,
	...props
}: RuiStepperItemProps) {
	return (
		<li
			{...props}
			class={cx('rui-stepper__item', `rui-stepper__item--${status}`, className)}
			aria-current={status === 'current' ? 'step' : undefined}
		>
			<span class="rui-stepper__marker" aria-hidden="true" />
			<span class="rui-stepper__text">
				{href ? (
					<a class="rui-stepper__label" href={href}>
						{children}
					</a>
				) : (
					<span class="rui-stepper__label">{children}</span>
				)}
				{status === 'complete' ? <span class="rui-stepper__status">{completeText}</span> : null}
				{description ? <span class="rui-stepper__description">{description}</span> : null}
			</span>
		</li>
	);
}
