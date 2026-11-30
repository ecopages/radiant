import '@ecopages/radiant/server/install-ssr-runtime';
import { expect, it, vi } from 'vitest';
import { FormStore } from './form-store';
import type { FieldRegistration, Resolver } from './types';

it('omits disabled paths from values and validation but retains their stored values', async () => {
	const resolver = vi.fn<Resolver>(async () => ({
		values: {},
		errors: { 'profile.hidden': { type: 'required', message: 'Hidden is required' } },
	}));
	const store = new FormStore({ resolver, defaultValues: { profile: { hidden: 'Secret', visible: 'Public' } } });
	const getValidity = vi.fn(() => ({ type: 'customError' }));
	let disabled = true;
	const registration: FieldRegistration = {
		element: document.createElement('input'),
		name: 'profile.hidden',
		getValue: () => 'Secret',
		setValue: () => {},
		getValidity,
		getDisabled: () => disabled,
	};
	store.register(registration);

	expect(await store.validate(['profile.hidden'])).toEqual({ outcome: 'passed' });
	expect(resolver).not.toHaveBeenCalled();
	expect(await store.validateAll()).toBe(true);
	expect(resolver).toHaveBeenCalledWith({ profile: { visible: 'Public' } }, { fields: {} }, {});
	expect(getValidity).not.toHaveBeenCalled();
	expect(store.getValues()).toEqual({ profile: { visible: 'Public' } });
	expect(store.getValue('profile.hidden')).toBe('Secret');

	store.setErrors('server', { 'profile.hidden': { type: 'server' } });
	expect(store.getState().isValid).toBe(true);
	disabled = false;
	expect(await store.validateAll()).toBe(false);
	expect(store.getValues()).toEqual({ profile: { hidden: 'Secret', visible: 'Public' } });
});
