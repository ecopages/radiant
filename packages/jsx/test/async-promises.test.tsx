import vm from 'node:vm';
import { describe, expect, test } from 'vitest';
import { rejectAsyncContent } from '../src/loading.ts';
import { jsx } from '../src/jsx-runtime.ts';
import { renderToStringAsync } from '../src/server.ts';
import { ignoreRejections } from '../src/ssr/ignore-rejections.ts';
import type { JsxRenderable } from '../src/types/index.ts';

describe('async promise boundaries', () => {
	test('renders a component returning a plain thenable, calling then once', async () => {
		let calls = 0;
		const thenable = {
			then(resolve: (value: JsxRenderable) => void) {
				calls += 1;
				resolve(jsx('p', { children: 'done' }));
			},
		};
		const AsyncThenable = (() => thenable) as unknown as () => Promise<JsxRenderable>;

		await expect(renderToStringAsync(() => jsx(AsyncThenable, {}))).resolves.toBe('<p>done</p>');
		expect(calls).toBe(1);
	});

	test('does not start a thenable it rejects as async content', async () => {
		let calls = 0;
		const thenable = { then: () => (calls += 1) };

		expect(() => rejectAsyncContent(thenable, 'the test')).toThrow(TypeError);
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(calls).toBe(0);
	});

	test('handles a rejected cross-realm promise before rejecting it as async content', async () => {
		const unhandled: unknown[] = [];
		const onUnhandled = (reason: unknown) => unhandled.push(reason);
		process.on('unhandledRejection', onUnhandled);

		try {
			const promise = vm.runInNewContext('Promise.reject(new Error("cross-realm boom"))') as Promise<unknown>;
			expect(() => rejectAsyncContent(promise, 'the test')).toThrow(TypeError);
			await new Promise((resolve) => setTimeout(resolve, 0));
		} finally {
			process.off('unhandledRejection', onUnhandled);
		}

		expect(unhandled).toEqual([]);
	});

	test('ignores a rejected cross-realm promise left after a render error', async () => {
		const unhandled: unknown[] = [];
		const onUnhandled = (reason: unknown) => unhandled.push(reason);
		process.on('unhandledRejection', onUnhandled);

		try {
			const promise = vm.runInNewContext('Promise.reject(new Error("cross-realm ignored"))') as Promise<unknown>;
			ignoreRejections(promise, false);
			await new Promise((resolve) => setTimeout(resolve, 0));
		} finally {
			process.off('unhandledRejection', onUnhandled);
		}

		expect(unhandled).toEqual([]);
	});
});
