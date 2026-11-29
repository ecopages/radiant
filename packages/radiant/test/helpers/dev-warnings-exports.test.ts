import { describe, expect, it } from 'vitest';
import * as devWarnings from '../../src/helpers/dev-warnings';

describe('@ecopages/radiant/helpers/dev-warnings', () => {
	it('publishes only warnOnceInDevelopment, and keeps the switch and the function-skip check internal', () => {
		expect(Object.keys(devWarnings)).toEqual(['warnOnceInDevelopment']);
	});
});
