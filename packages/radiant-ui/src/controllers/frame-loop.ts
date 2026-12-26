/** One callback on the loop of the page, awake or resting. */
export type FrameTask = {
	/** Returns `false` when there is nothing left to change. */
	run: (time: number) => boolean | void;
	/** Whether the task stays awake whatever `run` returns. */
	isKeptAwake: () => boolean;
	/** How often, in ms, the task runs while it rests. */
	restInterval?: number;
	/** Called after `run` threw and the task left the loop. */
	onError: () => void;
	/** Whether the next frame runs the task. Owned by the loop. */
	isAwake: boolean;
	/** The pending check of a resting task. Owned by the loop. */
	timer?: ReturnType<typeof setTimeout>;
};

const tasks = new Set<FrameTask>();
let frame = 0;

/** Puts `task` on the one loop of the page, awake. Adding it again changes nothing. */
export function addFrameTask(task: FrameTask): void {
	if (!tasks.has(task)) {
		tasks.add(task);
		wakeFrameTask(task);
	}
}

export function removeFrameTask(task: FrameTask): void {
	if (!tasks.delete(task)) {
		return;
	}
	stopTimer(task);
	if (![...tasks].some((other) => other.isAwake)) {
		cancelAnimationFrame(frame);
		frame = 0;
	}
	if (tasks.size === 0) {
		document.removeEventListener('visibilitychange', onVisibilityChange);
	}
}

/** Runs `task` on the next frame again. Does nothing for a task that is not on the loop. */
export function wakeFrameTask(task: FrameTask): void {
	if (!tasks.has(task)) {
		return;
	}
	stopTimer(task);
	task.isAwake = true;
	frame ||= requestAnimationFrame(tick);
}

function stopTimer(task: FrameTask): void {
	clearTimeout(task.timer);
	task.timer = undefined;
}

/**
 * Runs the awake tasks that were on the loop when the frame began and still are.
 *
 * @remarks One added during the frame waits for the next, so a task that leaves and joins cannot run for ever.
 */
function tick(): void {
	frame = 0;
	const time = performance.now();
	for (const task of [...tasks]) {
		if (tasks.has(task) && task.isAwake) {
			runTask(task, time);
		}
	}
}

function runTask(task: FrameTask, time: number): void {
	task.isAwake = false;
	try {
		if (task.run(time) !== false || task.isKeptAwake()) {
			wakeFrameTask(task);
		} else if (tasks.has(task) && !task.isAwake) {
			rest(task);
		}
	} catch (error) {
		if (tasks.has(task)) {
			removeFrameTask(task);
			task.onError();
		}
		reportError(error);
	}
}

/** @remarks A hidden page gets no timer; the loop waits for it to be shown, listening only until then. */
function rest(task: FrameTask): void {
	if (task.restInterval === undefined) {
		return;
	}
	if (document.hidden) {
		document.addEventListener('visibilitychange', onVisibilityChange);
		return;
	}
	task.timer ??= setTimeout(() => {
		task.timer = undefined;
		if (document.hidden) {
			rest(task);
		} else {
			runTask(task, performance.now());
		}
	}, task.restInterval);
}

function onVisibilityChange(): void {
	if (document.hidden) {
		return;
	}
	document.removeEventListener('visibilitychange', onVisibilityChange);
	for (const task of tasks) {
		if (!task.isAwake) {
			rest(task);
		}
	}
}
