import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RadiantController } from '../../src/core/radiant-controller';
import { onUpdated } from '../../src/decorators/on-updated';

describe('member reports of a production controller', () => {
	beforeEach(() => {
		vi.stubEnv('NODE_ENV', 'production');
		vi.stubGlobal('HTMLElement', class {});
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	const element = () => ({ isConnected: true, querySelectorAll: () => [] }) as unknown as Element;

	class Base extends RadiantController {
		constructor(host: Element) {
			super(host);
			this.createReactiveField('count', 5);
		}
	}

	test('delivers a field a base class created to a subclass @onUpdated', async () => {
		const seen: string[][] = [];
		class Derived extends Base {
			@onUpdated('count')
			record(changed: ReadonlySet<string>) {
				seen.push([...changed]);
			}
		}
		const controller = new Derived(element());

		controller.connect();
		await controller.updateComplete;

		expect(seen).toEqual([['count']]);
		controller.disconnect();
	});

	test('passes every written member to a host overriding updated()', async () => {
		const seen: string[][] = [];
		class Derived extends Base {
			override updated(changed: ReadonlySet<string>) {
				seen.push([...changed]);
			}
		}
		const controller = new Derived(element());
		controller.connect();
		await controller.updateComplete;
		seen.length = 0;

		(controller as unknown as { count: number }).count = 6;
		await controller.updateComplete;

		expect(seen).toEqual([['count']]);
		controller.disconnect();
	});
});
