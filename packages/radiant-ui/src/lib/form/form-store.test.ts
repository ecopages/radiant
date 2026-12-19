import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { FormContextValue } from './form-context';
import type { FormStateStore, NativeValidity } from './form-state-store';
import { FormStore } from './form-store';
import { createRulesResolver } from './resolvers';
import type { FieldError, Resolver, ValidationMode } from './types';

describe('FormStore', () => {
	it('validates required rules for registered fields', async () => {
		const store = new FormStore({ mode: 'onSubmit', defaultValues: { email: '' } });
		store.register({
			element: document.createElement('div'),
			name: 'email',
			rules: { required: 'Email is required' },
			getValue: () => '',
			setValue: () => {},
		});

		store.isSubmitted = true;
		const valid = await store.validateAll();

		expect(valid).toBe(false);
		expect(store.getFieldError('email')).toBe('Email is required');
		expect(store.shouldDisplayFieldError('email')).toBe(true);
	});

	describe('control validity', () => {
		it('adds a native error from an invalid control', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'tooShort', message: 'Enter all 6 characters' }),
			});

			expect(await store.validateAll()).toBe(false);
			expect(store.errors.code).toEqual({ type: 'tooShort', message: 'Enter all 6 characters' });
		});

		it('reports an invalid control without inventing a message', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError' }),
			});

			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBeUndefined();
			expect(store.errors.code).toEqual({ type: 'customError', message: undefined });
		});

		it('lets a rule message win over the control message', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				rules: { required: 'Code is required' },
				getValue: () => '',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Native message' }),
			});

			await store.validateAll();
			expect(store.errors.code).toEqual({ type: 'validation', message: 'Code is required' });
		});

		it('is not disabled by a custom resolver', async () => {
			const store = new FormStore<{ code: string }>({ resolver: async () => ({ values: {}, errors: {} }) });
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Too short' }),
			});

			expect(await store.validateAll()).toBe(false);
			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Too short');
		});

		it('uses the control message when the resolver error has none', async () => {
			const store = new FormStore<{ code: string }>({
				resolver: async () => ({ values: {}, errors: { code: { type: 'custom' } } }),
			});
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Too short' }),
			});

			expect(await store.validate(['code'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Too short');
			expect(await store.validateAll()).toBe(false);
			expect(store.errors.code).toEqual({ type: 'customError', message: 'Too short' });
		});

		it('clears the error once the control is valid', async () => {
			const store = new FormStore<{ code: string }>();
			let validity: NativeValidity | null = { type: 'customError', message: 'Too short' };
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => validity,
			});
			await store.validateAll();
			validity = null;

			expect(await store.validate(['code'])).toEqual({ outcome: 'passed' });
			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('ignores a control that reports no validity', async () => {
			const store = new FormStore<{ code: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => 'ab',
				setValue: () => {},
				getValidity: () => null,
			});

			expect(await store.validateAll()).toBe(true);
		});
	});

	describe('reset', () => {
		function registerField(store: FormStore<{ qty: number | null }>, defaultValue: unknown) {
			let current: unknown = null;
			const setValue = vi.fn((next: unknown) => {
				current = next;
			});
			store.register({ element: document.createElement('div'), name: 'qty', getValue: () => current, setValue });
			store.updateFieldOptions('qty', { defaultValue });
			return setValue;
		}

		it('restores the form defaultValues for a field without its own default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const setValue = registerField(store, null);
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(1);
			expect(setValue).toHaveBeenLastCalledWith(1);
		});

		it('lets an explicit field default win over the form defaultValues', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			registerField(store, 3);
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(3);
		});

		it('stops using a field default that was later removed', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const setValue = registerField(store, 3);
			store.updateFieldOptions('qty', { defaultValue: null });
			store.setValue('qty', 5);

			store.reset();

			expect(store.getValues().qty).toBe(1);
			expect(setValue).toHaveBeenLastCalledWith(1);
		});
	});

	describe('a control that answers for its validity after its path was validated', () => {
		type Fact = NativeValidity | null | undefined;
		const tooShort: NativeValidity = { type: 'tooShort', message: 'Enter all 6 characters' };
		const fromTheApp: NativeValidity = { type: 'customError', message: 'From the app' };
		const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

		function control(store: FormStore<{ code: string }>, validity: { current: Fact }) {
			return store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getValidity: () => validity.current,
			});
		}

		it('replaces the reported fact when the control says it is valid', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			store.reportNative({ code: fromTheApp });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, validity);
			await store.validate(['code']);
			expect(store.getFieldError('code')).toBe('From the app');

			validity.current = null;
			handle.refresh();
			await settled();

			expect(store.getFieldError('code')).toBeUndefined();
		});

		it.each(['registers with', 'reports later'])(
			'follows a control that %s a value the user already gave it',
			async (when) => {
				const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
				store.reportNative({ code: fromTheApp });
				await store.validate(['code']);
				let edited = when === 'registers with';
				let value = edited ? '123456' : '';
				const handle = store.register({
					element: document.createElement('div'),
					name: 'code',
					getValue: () => value,
					setValue: () => {},
					getValidity: () => (edited ? null : undefined),
					getEdited: () => edited,
				});

				edited = true;
				value = '123456';
				handle.refresh();
				await settled();

				expect(store.getValues().code).toBe('123456');
				expect(store.getFieldError('code')).toBeUndefined();
			},
		);

		it('supersedes a validation still in flight when a control brings a value', async () => {
			const store = new FormStore<{ code: string }>({
				defaultValues: { code: '' },
				resolver: async (values) => ({
					values: {},
					errors: values.code ? {} : { code: { type: 'required', message: 'Required' } },
				}),
			});
			const validation = store.validate(['code']);
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '123456',
				setValue: () => {},
				getEdited: () => true,
			});

			await expect(validation).resolves.toEqual({ outcome: 'overtaken' });
			await settled();

			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('follows a control registered by a subscriber that is told of the verdict', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			store.reportNative({ code: fromTheApp });
			const stop = store.subscribe(() => {
				stop();
				control(store, { current: null });
			});

			await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'passed' });
			await settled();

			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('keeps a reported fact whose params hold a bigint', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			store.reportNative({
				code: { type: 'rangeOverflow', message: 'Too large', params: { max: 9007199254740993n } },
			});

			await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe('Too large');
		});

		it('takes the params of a control that spells a reported bigint as a string', async () => {
			const tooLarge = { type: 'rangeOverflow', message: 'Too large' };
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			store.reportNative({ code: { ...tooLarge, params: { max: 1n } } });
			await store.validate(['code']);

			control(store, { current: { ...tooLarge, params: { max: '1n' } } });
			await settled();

			expect(store.errors.code).toEqual({ ...tooLarge, params: { max: '1n' } });
		});

		it('shows the resolver error again once a control is enabled with nothing left to report', async () => {
			const store = new FormStore<{ code: string }>({
				defaultValues: { code: '' },
				resolver: async () => ({ values: {}, errors: { code: { type: 'taken', message: 'Taken' } } }),
			});
			let disabled = false;
			let validity: NativeValidity | null = tooShort;
			const handle = store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getValidity: () => validity,
				getDisabled: () => disabled,
			});
			await store.validate(['code']);

			disabled = true;
			handle.refresh();
			await settled();
			disabled = false;
			validity = null;
			handle.refresh();
			await settled();

			expect(store.getFieldError('code')).toBe('Taken');
		});

		it('shows the error again when an invalid control is enabled again', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			let disabled = false;
			const handle = store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getValidity: () => tooShort,
				getDisabled: () => disabled,
			});
			await store.validate(['code']);

			disabled = true;
			handle.refresh();
			await settled();
			expect(store.getFieldError('code')).toBeUndefined();

			disabled = false;
			handle.refresh();
			await settled();
			expect(store.getFieldError('code')).toBe('Enter all 6 characters');
		});

		it('shows the error of a control that turns out invalid', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, validity);
			await store.validate(['code']);

			validity.current = tooShort;
			handle.refresh();
			await settled();

			expect(store.getFieldError('code')).toBe('Enter all 6 characters');
		});

		it('follows a control registered for the path again', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			const first = control(store, { current: tooShort });
			await store.validate(['code']);
			first.unregister();

			control(store, { current: null });
			await settled();

			expect(store.getFieldError('code')).toBeUndefined();
		});

		it('takes the control message over a reported one of the same type', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			store.reportNative({ code: fromTheApp });
			const validity: { current: Fact } = { current: undefined };
			const handle = control(store, validity);
			await store.validate(['code']);

			validity.current = { type: 'customError', message: 'From the control' };
			handle.refresh();
			await settled();

			expect(store.getFieldError('code')).toBe('From the control');
		});

		it('keeps the resolver error with the row it judged when two rows swap names', async () => {
			const store = new FormStore({
				resolver: async () => ({ values: {}, errors: { a: { type: 'taken', message: 'Taken' } } }),
			});
			const row = (name: string) =>
				store.register({
					element: document.createElement('div'),
					name,
					getValue: () => '',
					setValue: () => {},
				});
			const first = row('a');
			const second = row('b');
			await store.validate(['a', 'b']);

			first.rename('b');
			second.rename('a');
			first.refresh();
			second.refresh();

			expect(store.getFieldError('b')).toBe('Taken');
			expect(store.getFieldError('a')).toBeUndefined();
		});

		it('leaves a cleared error cleared while the control answers as it did', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			const handle = control(store, { current: tooShort });
			await store.validate(['code']);

			store.clearErrors('code');
			handle.refresh();
			await settled();

			expect(store.getFieldError('code')).toBeUndefined();
		});

		it.each([
			['nothing else changed', false],
			['another value was written since', true],
		])('publishes the new message of an unchanged value with the same kind of error when %s', async (_, write) => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = new FormStore<{ code: string; other: string }>({
				resolver,
				mode: 'onChange',
				defaultValues: { code: '', other: '' },
			});
			let max = 10;
			control(store, {
				get current() {
					return { type: 'rangeOverflow', message: `At most ${max}`, params: { max } };
				},
			});
			await store.handleFieldChange('code');

			max = 8;
			if (write) {
				store.setValue('other', '1');
			}
			await store.handleFieldChange('code');

			expect(store.errors.code).toEqual({ type: 'rangeOverflow', message: 'At most 8', params: { max: 8 } });
			expect(resolver).toHaveBeenCalledTimes(write ? 2 : 1);
		});

		it('validates nothing for a path that was never validated', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = new FormStore<{ code: string }>({ resolver, defaultValues: { code: '' } });

			control(store, { current: tooShort }).refresh();
			await settled();

			expect(resolver).not.toHaveBeenCalled();
		});
	});

	describe('a validation the store has moved past', () => {
		const required = async (values: Record<string, unknown>) => ({
			values: {},
			errors: values.code ? {} : { code: { type: 'required', message: 'Required' } },
		});

		it('resolves overtaken without another resolver call when the value is written while it is pending', async () => {
			const resolver = vi.fn(required);
			const store = new FormStore<{ code: string }>({ resolver, defaultValues: { code: '' } });
			const validation = store.validate(['code']);
			store.setValue('code', '1');

			await expect(validation).resolves.toEqual({ outcome: 'overtaken' });
			expect(store.getFieldError('code')).toBeUndefined();
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it.each(['onSubmit', 'onChange'] as const)(
			'writes no error for the old value when the resolver itself brings the new one, in mode %s',
			async (mode) => {
				let value = '';
				let edited = false;
				const store = new FormStore<{ code: string }>({
					mode,
					defaultValues: { code: '' },
					resolver: (values) => {
						if (!edited) {
							edited = true;
							value = '123456';
							handle.refresh();
						}
						return required(values);
					},
				});
				const handle = store.register({
					element: document.createElement('div'),
					name: 'code',
					getValue: () => value,
					setValue: () => {},
					getEdited: () => edited,
				});

				await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'overtaken' });
				await new Promise((resolve) => setTimeout(resolve, 0));

				expect(store.getFieldError('code')).toBeUndefined();
			},
		);

		it('resolves overtaken for a disabled path that a subscriber validates again', async () => {
			const store = new FormStore<{ code: string }>({ resolver: required, defaultValues: { code: '' } });
			let disabled = true;
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getDisabled: () => disabled,
			});
			let newer: Promise<unknown> | undefined;
			const stop = store.subscribe(() => {
				stop();
				disabled = false;
				newer = store.validate(['code']);
			});

			await expect(store.validate(['code'])).resolves.toEqual({ outcome: 'overtaken' });
			await expect(newer).resolves.toEqual({ outcome: 'invalid' });
		});
	});

	describe('resolver calls with an async resolver', () => {
		const tooShort: NativeValidity = { type: 'tooShort', message: 'Enter all 6 characters' };
		const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

		/** Each scenario returns the resolver calls made after the path was first validated; the counts are never above the published version's. */
		const callScenarios: Record<string, (Store: typeof FormStore) => Promise<number>> = {
			'a control registers, refreshes and registers again': async (Store) => {
				const { resolver, register, judge } = counted(Store);
				const handle = register();
				await judge();
				handle.refresh();
				handle.unregister();
				register().refresh();
				await settled();
				return resolver.mock.calls.length;
			},
			'a disabled control is enabled again': async (Store) => {
				const { resolver, register, judge, state } = counted(Store);
				const handle = register();
				await judge();
				state.disabled = true;
				handle.refresh();
				state.disabled = false;
				handle.refresh();
				await settled();
				return resolver.mock.calls.length;
			},
			'an edited control registers in mode onChange': async (Store) => {
				const { resolver, register, judge, state } = counted(Store, 'onChange');
				await judge();
				state.value = '1';
				state.edited = true;
				register();
				await settled();
				return resolver.mock.calls.length;
			},
			'an edited control refreshes in mode onChange': async (Store) => {
				const { resolver, register, judge, state } = counted(Store, 'onChange');
				const handle = register();
				await judge();
				state.value = '1';
				state.edited = true;
				handle.refresh();
				await settled();
				return resolver.mock.calls.length;
			},
			'an edited control registers in mode onSubmit': async (Store) => {
				const { resolver, register, judge, state } = counted(Store);
				await judge();
				state.value = '1';
				state.edited = true;
				register();
				await settled();
				return resolver.mock.calls.length;
			},
			'a fact is reported for the values already judged': async (Store) => {
				const { store, resolver, judge } = counted(Store);
				await judge();
				store.reportNative({ code: tooShort });
				await settled();
				return resolver.mock.calls.length;
			},
			'a fact is reported after a write the mode does not validate': async (Store) => {
				const { store, resolver, judge } = counted(Store);
				await judge();
				store.setValue('code', '1');
				store.reportNative({ code: tooShort });
				await settled();
				return resolver.mock.calls.length;
			},
			'a fact is reported while the resolver is pending': async (Store) => {
				const { store, resolver } = counted(Store);
				const validation = store.validate(['code']);
				store.reportNative({ code: tooShort });
				await validation;
				await settled();
				return resolver.mock.calls.length - 1;
			},
			'a fact is reported while the whole form is validating': async (Store) => {
				const { store, resolver, register } = counted(Store);
				register();
				const validation = store.validate();
				store.reportNative({ code: tooShort });
				await validation;
				await settled();
				return resolver.mock.calls.length - 1;
			},
		};

		function counted(Store: typeof FormStore, mode: ValidationMode = 'onSubmit') {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = new Store<{ code: string }>({ resolver, mode, defaultValues: { code: '' } });
			const state = { value: '', edited: false, disabled: false };
			const register = () =>
				store.register({
					element: document.createElement('div'),
					name: 'code',
					getValue: () => state.value,
					setValue: () => {},
					getEdited: () => state.edited,
					getDisabled: () => state.disabled,
				});
			const judge = async () => {
				await store.validate(['code']);
				resolver.mockClear();
			};
			return { store, resolver, register, judge, state };
		}

		it.each([
			['a control registers, refreshes and registers again', 0],
			['a disabled control is enabled again', 0],
			['an edited control registers in mode onChange', 1],
			['an edited control refreshes in mode onChange', 1],
			['an edited control registers in mode onSubmit', 0],
			['a fact is reported for the values already judged', 0],
			['a fact is reported after a write the mode does not validate', 1],
			['a fact is reported while the resolver is pending', 0],
			['a fact is reported while the whole form is validating', 0],
		])('%s: %i', async (scenario, calls) => {
			await expect(callScenarios[scenario]!(FormStore)).resolves.toBe(calls);
		});
	});

	describe('a reported fact and what the resolver is given', () => {
		const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
		const tooShort: NativeValidity = { type: 'tooShort', message: 'Enter all 6 characters' };

		/** Answers with what it was given, so the published error shows which call it came from. */
		const echo: Resolver = async (values, { fields }) => ({
			values: {},
			errors: {
				code: {
					type: 'echo',
					message: JSON.stringify([values.country ?? null, fields.country?.rules ?? null]),
				},
			},
		});

		function form() {
			const resolver = vi.fn(echo);
			const store = new FormStore<{ code: string; country: string }>({
				resolver,
				defaultValues: { code: '', country: 'FR' },
			});
			const country = { value: '', disabled: false, rules: undefined as { required: boolean } | undefined };
			store.register({
				element: document.createElement('div'),
				name: 'country',
				getValue: () => country.value,
				setValue: (value) => {
					country.value = value as string;
				},
				getDisabled: () => country.disabled,
				getRules: () => country.rules,
			});
			store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
			});
			return { store, resolver, country };
		}

		type Form = ReturnType<typeof form>;

		it.each([
			['another value is written', ({ store }: Form) => store.setValue('country', 'IT'), '["IT",null]'],
			['another field is disabled', ({ country }: Form) => (country.disabled = true), '[null,null]'],
			[
				'the rules of another field change',
				({ country }: Form) => (country.rules = { required: true }),
				'["FR",{"required":true}]',
			],
		])('runs the resolver again when %s', async (_, change, expected) => {
			const state = form();
			await state.store.validate(['code']);
			state.resolver.mockClear();

			change(state);
			state.store.reportNative({ code: null });
			await settled();

			expect(state.resolver).toHaveBeenCalledTimes(1);
			expect(state.store.getFieldError('code')).toBe(expected);
		});

		it('runs the new resolver after the resolver is swapped', async () => {
			const { store } = form();
			await store.validate(['code']);
			const next = vi.fn(async () => ({ values: {}, errors: { code: { type: 'new', message: 'New' } } }));

			store.updateOptions({ resolver: next });
			store.reportNative({ code: null });
			await settled();

			expect(next).toHaveBeenCalledTimes(1);
			expect(store.getFieldError('code')).toBe('New');
		});

		it('runs the resolver again after a whole form validation that rejected', async () => {
			const { store, resolver } = form();
			await store.validate(['code']);
			store.setValue('country', 'IT');
			resolver.mockRejectedValueOnce(new Error('down'));
			await expect(store.validate()).rejects.toThrow('down');
			resolver.mockClear();

			store.reportNative({ code: null });
			await settled();

			expect(resolver).toHaveBeenCalledTimes(1);
			expect(store.getFieldError('code')).toBe('["IT",null]');
		});

		it('leaves a reported fact to the pending run instead of showing it with an older answer', async () => {
			const answers: (() => void)[] = [];
			const resolver = vi.fn(
				() =>
					new Promise<{ values: Record<string, never>; errors: Record<string, never> }>((resolve) =>
						answers.push(() => resolve({ values: {}, errors: {} })),
					),
			);
			const store = new FormStore<{ code: string }>({ resolver, defaultValues: { code: 'a' } });
			const first = store.validate(['code']);
			answers[0]!();
			await first;
			store.setValue('code', 'b');
			const second = store.validate(['code']);

			store.reportNative({ code: tooShort });

			expect(resolver).toHaveBeenCalledTimes(2);
			expect(store.getFieldError('code')).toBeUndefined();
			answers[1]!();
			await expect(second).resolves.toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('code')).toBe(tooShort.message);
		});

		it('validates a path the pending whole form validation does not read', async () => {
			const resolver = vi.fn(echo);
			const store = new FormStore<{ other: string }>({ resolver, defaultValues: { other: '' } });
			store.setErrors('server', { other: { type: 'server', message: 'Server' } });
			const validation = store.validate();

			store.reportNative({ other: tooShort });
			await validation;
			await settled();

			expect(resolver).toHaveBeenCalledTimes(2);
		});

		it('does not bring back a cleared error when the control answers differently', async () => {
			const store = new FormStore<{ code: string }>({ defaultValues: { code: '' } });
			let validity: NativeValidity | null = tooShort;
			const handle = store.register({
				element: document.createElement('div'),
				name: 'code',
				getValue: () => '',
				setValue: () => {},
				getValidity: () => validity,
			});
			await store.validate(['code']);

			store.clearErrors('code');
			validity = { type: 'customError', message: 'Other' };
			handle.refresh();

			expect(store.getFieldError('code')).toBeUndefined();
		});
	});

	describe('register', () => {
		function makeField(name: string) {
			let current: unknown;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => (current = next)),
			};
		}

		it('keeps the form default when the field registers with a null default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });

			expect(store.getValues().qty).toBe(1);
			expect(field.setValue).toHaveBeenLastCalledWith(1);
		});

		it('does not seed null into the store for a field with no default', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit' });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });

			expect(field.setValue).toHaveBeenLastCalledWith(undefined);
		});

		it('picks up a form default set after the field registered', () => {
			const store = new FormStore<{ qty: number | null }>({ mode: 'onSubmit' });
			const field = makeField('qty');
			store.register({ ...field, defaultValue: null });
			store.updateOptions({ mode: 'onSubmit', defaultValues: { qty: 1 } });
			store.reset();

			expect(store.getValues().qty).toBe(1);
		});
	});

	describe('FormStateStore', () => {
		it('satisfies the interface and is the type of the form context store', () => {
			expectTypeOf<FormStore>().toExtend<FormStateStore>();
			expectTypeOf<FormContextValue['store']>().toEqualTypeOf<FormStateStore | undefined>();
		});

		it('reads values and keeps a snapshot stable until state changes', () => {
			const store = new FormStore({ defaultValues: { title: 'A' } });
			const first = store.getSnapshot();

			expect(store.getValue('title')).toBe('A');
			expect(store.getSnapshot()).toBe(first);

			store.setValue('title', 'B');

			expect(store.getSnapshot()).not.toBe(first);
			expect(store.getSnapshot().values).toEqual({ title: 'B' });
			expect(first.values).toEqual({ title: 'A' });
		});

		it('keeps the snapshot in step with direct assignment to values and with setErrors', () => {
			const store = new FormStore<{ a: string }>();
			const first = store.getSnapshot();

			store.setErrors('server', { a: { message: 'x' } });
			expect(store.getSnapshot().errors).toEqual({ a: { message: 'x' } });
			store.values = { a: 'y' };
			expect(store.getSnapshot().values).toEqual({ a: 'y' });
			expect(store.getSnapshot()).not.toBe(first);
		});

		it('blur marks the field touched and validates per mode', async () => {
			const store = new FormStore<{ a: string }>({ mode: 'onBlur' });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Req' },
				getValue: () => '',
				setValue: () => {},
			});

			store.blur('a');
			await vi.waitFor(() => expect(store.getFieldError('a')).toBe('Req'));
			expect(store.touched.a).toBe(true);
		});

		it('reflects a field default seeded at registration in the snapshot', () => {
			const store = new FormStore<{ title: string }>();
			expect(store.getSnapshot().values).toEqual({});

			store.register({
				element: document.createElement('div'),
				name: 'title',
				defaultValue: 'Seeded',
				getValue: () => 'Seeded',
				setValue: () => {},
			});

			expect(store.getSnapshot().values).toEqual({ title: 'Seeded' });
		});

		it('validates the given paths or everything and reports validity', async () => {
			const store = new FormStore<{ a: string; b: string }>();
			for (const name of ['a', 'b']) {
				store.register({
					element: document.createElement('div'),
					name,
					rules: { required: `${name} required` },
					getValue: () => '',
					setValue: () => {},
				});
			}

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('a required');
			expect(store.getFieldError('b')).toBeUndefined();
			expect(await store.validate()).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('b')).toBe('b required');
		});

		it('merges source errors, keeps them through validation, and clears them by source', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});
			const listener = vi.fn();
			store.subscribe(listener);

			store.setErrors('server', { a: { type: 'server', message: 'Taken' } });

			expect(listener).toHaveBeenCalledTimes(1);
			expect(store.getFieldError('a')).toBe('Taken');
			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('Taken');

			store.setErrors('server', {});

			expect(store.getFieldError('a')).toBeUndefined();
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('exposes errors as read-only, so source errors cannot become permanent', () => {
			const store = new FormStore<{ a: string }>();
			store.setErrors('server', { a: { type: 'server', message: 'Taken' } });

			expect(() => {
				// @ts-expect-error `errors` has no setter
				store.errors = { ...store.errors };
			}).toThrow(TypeError);

			store.setErrors('server', {});
			expect(store.errors).toEqual({});
		});

		it('resolves overtaken for a validation a newer one for the same path superseded', async () => {
			const releases: Array<(errors: Record<string, FieldError>) => void> = [];
			const store = new FormStore<{ a: string }>({
				resolver: () =>
					new Promise((resolve) => {
						releases.push((errors) => resolve({ values: {}, errors }));
					}),
			});
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
			});

			const first = store.validate(['a']);
			const second = store.validate(['a']);
			releases[1]?.({ a: { message: 'Taken' } });
			expect(await second).toEqual({ outcome: 'invalid' });
			releases[0]?.({});

			expect(await first).toEqual({ outcome: 'overtaken' });
			expect(store.getFieldError('a')).toBe('Taken');
		});

		it.each([
			['passes', {}],
			['is invalid', { b: { message: 'Bad' } }],
		] as const)(
			'resolves overtaken for validate(["a","b"]) when a is superseded and b %s',
			async (_label, bErrors) => {
				const calls: Array<{ name: string; release: (errors: Record<string, FieldError>) => void }> = [];
				const store = new FormStore<{ a: string; b: string }>({
					resolver: (_values, _context, options) =>
						new Promise((resolve) => {
							calls.push({
								name: options?.names?.[0] ?? '',
								release: (errors) => resolve({ values: {}, errors }),
							});
						}),
				});
				for (const name of ['a', 'b']) {
					store.register({
						element: document.createElement('div'),
						name,
						getValue: () => 'x',
						setValue: () => {},
					});
				}

				const both = store.validate(['a', 'b']);
				const newer = store.validate(['a']);
				calls[1]?.release({});
				await newer;
				calls[0]?.release({});
				await vi.waitFor(() => expect(calls).toHaveLength(3));
				calls[2]?.release(bErrors);

				expect(await both).toEqual({ outcome: 'overtaken' });
			},
		);

		it('lets a source message win over a rule message and clears sources on reset', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Rule' },
				getValue: () => '',
				setValue: () => {},
			});
			store.setErrors('server', { a: { message: 'Server' } });
			await store.validate(['a']);

			expect(store.getFieldError('a')).toBe('Server');

			store.reset();

			expect(store.getFieldError('a')).toBeUndefined();
		});
	});

	describe('nested values', () => {
		function field(name: string, initial: unknown = undefined, extra: object = {}) {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => {
					current = next;
				}),
				...extra,
			};
		}

		it('addresses dotted field names as a nested tree', () => {
			const defaults = { profile: { name: 'Ada' }, rows: [{ title: 'T' }] };
			const store = new FormStore({ defaultValues: defaults });
			store.register(field('profile.name'));
			store.register(field('rows.0.title'));

			expect(store.getValues()).toEqual(defaults);
			expect(store.getSnapshot().values).toEqual(defaults);
			expect(store.getValue('profile.name')).toBe('Ada');
		});

		it('writes by path and seeds controls from a nested default tree', () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Grace', city: 'NYC' } } });
			const name = field('profile.name');
			store.register(name);

			expect(name.setValue).toHaveBeenCalledWith('Grace');

			store.setValue('profile.name', 'Hopper');

			expect(store.getSnapshot().values).toEqual({ profile: { name: 'Hopper', city: 'NYC' } });
			expect(name.setValue).toHaveBeenLastCalledWith('Hopper');
		});

		it('seeds a field default at its path and restores nested defaults on reset', () => {
			const store = new FormStore({ defaultValues: { profile: { city: 'NYC' } } });
			store.register(field('profile.name', undefined, { defaultValue: 'Seeded' }));

			expect(store.getSnapshot().values).toEqual({ profile: { city: 'NYC', name: 'Seeded' } });

			store.setValue('profile.name', 'Changed');
			store.reset();

			expect(store.getSnapshot().values).toEqual({ profile: { city: 'NYC', name: 'Seeded' } });
		});

		it('hands rules and resolvers nested values', async () => {
			const seen: unknown[] = [];
			const store = new FormStore();
			store.register(
				field('profile.name', '', {
					rules: {
						required: 'Name required',
						validate: (_value: unknown, values: unknown) => {
							seen.push(values);
							return true;
						},
					},
				}),
			);

			expect(await store.validate()).toEqual({ outcome: 'invalid' });
			expect(store.errors['profile.name']?.message).toBe('Name required');

			store.setValue('profile.name', 'Ada');
			expect(await store.validate()).toEqual({ outcome: 'passed' });
			expect(seen.at(-1)).toEqual({ profile: { name: 'Ada' } });
		});
	});

	describe('FieldError contract', () => {
		it('treats an entry without a message as an invalid field that shows no text', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});
			store.isSubmitted = true;

			store.setErrors('server', { a: {} });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBeUndefined();
			expect(store.shouldDisplayFieldError('a')).toBe(true);
		});

		it('treats an empty message like a missing one', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'ok',
				setValue: () => {},
			});

			store.setErrors('server', { a: { message: '' } });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBeUndefined();
		});

		it('lets a host source replace its own validation and the later source win', async () => {
			const store = new FormStore<{ a: string }>();
			store.register({
				element: document.createElement('div'),
				name: 'a',
				rules: { required: 'Rule' },
				getValue: () => '',
				setValue: () => {},
				getValidity: () => ({ type: 'customError', message: 'Native' }),
			});
			await store.validate(['a']);
			expect(store.errors.a?.message).toBe('Rule');

			store.setErrors('server', { a: { message: 'Server' } });
			expect(store.errors.a?.message).toBe('Server');

			store.setErrors('audit', { a: { message: 'Audit' } });
			expect(store.errors.a?.message).toBe('Audit');
		});
	});

	describe('paths and ordering', () => {
		function field(name: string, initial: unknown) {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: vi.fn((next: unknown) => {
					current = next;
				}),
			};
		}

		it('rewrites registered descendants when a parent branch is replaced', async () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
			const name = field('profile.name', 'Ada');
			store.register(name);

			store.setValue('profile', { name: 'Grace' });

			expect(name.setValue).toHaveBeenLastCalledWith('Grace');
			expect(store.getValue('profile.name')).toBe('Grace');
			expect(store.getValues()).toEqual({ profile: { name: 'Grace' } });
		});

		it('rewrites a registered ancestor when a descendant path is written', () => {
			const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
			const profile = field('profile', { name: 'Ada' });
			store.register(profile);

			store.setValue('profile.name', 'Grace');

			expect(profile.setValue).toHaveBeenLastCalledWith({ name: 'Grace' });
		});

		it('keeps the value when a field is renamed beneath its previous path', () => {
			const store = new FormStore({ defaultValues: { a: 'kept' } });
			const handle = store.register(field('a', 'kept'));

			handle.rename('a.b');

			expect(store.getValues()).toEqual({ a: { b: 'kept' } });
			expect(store.getRegisteredFieldNames()).toEqual(['a.b']);
		});

		it('accepts dotted paths in the typed error, touched and dirty records', () => {
			const store = new FormStore<{ profile: { name: string } }>({
				resolver: async () => ({ values: {}, errors: { 'profile.name': { message: 'bad' } } }),
			});
			store.register(field('profile.name', 'x'));
			store.markTouched('profile.name');
			const touched: boolean | undefined = store.touched['profile.name'];
			const dirty: boolean | undefined = store.dirty['profile.name'];

			expect(touched).toBe(true);
			expect(dirty).toBeUndefined();
		});

		it('lets the source set most recently win among sources of one rank', () => {
			const store = new FormStore<{ a: string }>();
			store.setErrors('server', { a: { message: 'first' } });
			store.setErrors('audit', { a: { message: 'second' } });
			store.setErrors('server', { a: { message: 'updated' } });

			expect(store.errors.a?.message).toBe('updated');
		});
	});

	describe('a value written to the store is a change', () => {
		function field(name: string, initial: unknown = '') {
			let current = initial;
			return {
				element: document.createElement('div'),
				name,
				getValue: () => current,
				setValue: (next: unknown) => {
					current = next;
				},
			};
		}

		it('marks the field dirty and validates it per mode', async () => {
			const store = new FormStore<{ a: string }>({ mode: 'onChange' });
			store.register({ ...field('a'), rules: { required: 'Req' } });

			store.setValue('a', '');
			await vi.waitFor(() => expect(store.getFieldError('a')).toBe('Req'));

			expect(store.dirty.a).toBe(true);
		});

		it('clears a host error at the path when the user edits that field', async () => {
			const store = new FormStore<{ a: string; b: string }>();
			const a = field('a', 'x');
			store.register(a);
			store.register(field('b', 'y'));
			store.setErrors('server', { a: { message: 'Taken' }, b: { message: 'Other' } });
			a.setValue('typed');

			await store.handleFieldChange('a');

			expect(store.errors.a).toBeUndefined();
			expect(store.errors.b?.message).toBe('Other');
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('drops a change event for a value the store already holds', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register(field('a', 'x'));
			store.setErrors('server', { a: { message: 'Taken' } });
			const listener = vi.fn();
			store.subscribe(listener);

			await store.handleFieldChange('a');

			expect(store.errors.a?.message).toBe('Taken');
			expect(listener).not.toHaveBeenCalled();
		});

		it('revalidates an unchanged value when the control became invalid, as mode onChange asks', async () => {
			let invalid = false;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' }, mode: 'onChange' });
			store.register({
				...field('a', 'x'),
				getValidity: () => (invalid ? { type: 'badInput' } : null),
			});
			await store.handleFieldChange('a');
			expect(store.errors.a).toBeUndefined();

			invalid = true;
			await store.handleFieldChange('a');

			expect(store.errors.a?.type).toBe('badInput');
			expect(store.dirty.a).toBeUndefined();
		});

		it('leaves an unchanged valid value alone in mode onSubmit', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({ ...field('a', 'x'), getValidity: () => ({ type: 'badInput' }) });

			await store.handleFieldChange('a');

			expect(store.errors.a).toBeUndefined();
		});

		it('clears a host error at the path when a value is written through setValue', () => {
			const store = new FormStore<{ a: string }>();
			store.register(field('a'));
			store.setErrors('server', { a: { message: 'Taken' } });

			store.setValue('a', 'fixed');

			expect(store.errors.a).toBeUndefined();
		});
	});

	describe('reported native validity and failing validation', () => {
		it('blocks whole-form validation on a path whose control is not registered here', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('elsewhere', 'x');
			store.reportNative({
				elsewhere: { type: 'valueMissing', params: { required: true }, message: 'Fill this in' },
			});

			expect(await store.validateAll()).toBe(false);
			expect(store.errors.elsewhere).toEqual({
				type: 'valueMissing',
				params: { required: true },
				message: 'Fill this in',
			});
		});

		it('notifies about the written value even when change validation rejects', async () => {
			const store = new FormStore<{ title: string }>({
				mode: 'onChange',
				resolver: async () => {
					throw new Error('resolver down');
				},
			});
			store.register({
				element: document.createElement('div'),
				name: 'title',
				getValue: () => 'x',
				setValue: () => {},
			});
			const listener = vi.fn();
			store.subscribe(listener);
			const reported = vi.fn();
			const onError = (event: ErrorEvent) => {
				event.preventDefault();
				reported(event.error);
			};
			window.addEventListener('error', onError);

			store.setValue('title', 'After');
			await vi.waitFor(() => expect(reported).toHaveBeenCalled());
			window.removeEventListener('error', onError);

			expect(listener).toHaveBeenCalled();
			expect(store.dirty.title).toBe(true);
		});
	});

	describe('native facts', () => {
		it('keeps a reported fact through a write and replaces or clears it on the next report', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('elsewhere', 'x');
			store.reportNative({ elsewhere: { type: 'tooShort', params: { minLength: 8 } } });
			expect(store.errors.elsewhere).toBeUndefined();
			await store.validate(['elsewhere']);
			expect(store.errors.elsewhere).toEqual({ type: 'tooShort', params: { minLength: 8 }, message: undefined });

			store.reportNative({ elsewhere: { type: 'valueMissing' } });
			await vi.waitFor(() => expect(store.errors.elsewhere?.type).toBe('valueMissing'));

			store.reportNative({ elsewhere: null });
			expect(await store.validate(['elsewhere'])).toEqual({ outcome: 'passed' });
		});

		it('reports several facts in one call and clears the one a null withdraws', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('first', 'x');
			store.setValue('second', 'x');
			store.reportNative({ first: { type: 'valueMissing' }, second: { type: 'valueMissing' } });
			expect(await store.validate(['first'])).toEqual({ outcome: 'invalid' });

			store.reportNative({ first: null });

			expect(await store.validate(['first'])).toEqual({ outcome: 'passed' });
			expect(await store.validate(['second'])).toEqual({ outcome: 'invalid' });
		});

		it('drops the fact of a path that left when it is reported null', async () => {
			const store = new FormStore<{ a: string }>();
			store.setValue('row', 'x');
			store.reportNative({ row: { type: 'valueMissing' } });
			expect(await store.validate(['row'])).toEqual({ outcome: 'invalid' });
			store.setValue('row', undefined);

			store.reportNative({ row: null });

			expect(await store.validate(['row'])).toEqual({ outcome: 'passed' });
		});

		it('touches a path on blur', () => {
			const store = new FormStore<{ a: string }>();

			store.blur('a');

			expect(store.touched.a).toBe(true);
		});

		it('does not read through Object.prototype for a field named constructor', () => {
			const store = new FormStore<Record<string, string>>();
			store.register({
				element: document.createElement('div'),
				name: 'constructor',
				getValue: () => 'x',
				setValue: () => {},
			});

			expect(store.shouldDisplayFieldError('constructor')).toBe(false);
			expect(store.getFieldError('toString')).toBeUndefined();
			expect(store.getValue('constructor')).toBe('x');
		});

		it('clears reported facts on reset', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'a@b.co' } });
			store.reportNative({ a: { type: 'typeMismatch' } });

			store.reset();

			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('keeps a resolver issue whole, params and type, for formatError', async () => {
			const store = new FormStore<{ age: number }>({
				mode: 'onChange',
				resolver: async () => ({ values: {}, errors: { age: { type: 'min', params: { min: 18 } } } }),
			});
			store.register({
				element: document.createElement('div'),
				name: 'age',
				getValue: () => 3,
				setValue: () => {},
			});

			await store.validate(['age']);

			expect(store.errors.age).toEqual({ type: 'min', params: { min: 18 } });
		});

		it('binds a reported fact to a held path without counting it as a change', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' }, mode: 'onChange' });
			const listener = vi.fn();
			store.subscribe(listener);

			store.reportNative({ a: { type: 'typeMismatch' } });

			expect(listener).not.toHaveBeenCalled();
			expect(store.dirty.a).toBeUndefined();
			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
		});

		it('ignores a reported fact for a path it does not hold', async () => {
			const store = new FormStore<{ a: string }>();

			store.reportNative({ nowhere: { type: 'valueMissing' } });

			expect(await store.validate(['nowhere'])).toEqual({ outcome: 'passed' });
		});

		it('re-validates a path that already failed when a fact is reported', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.setErrors('server', { a: { message: 'Taken' } });

			store.reportNative({ a: null });
			await Promise.resolve();

			expect(store.errors.a?.message).toBe('Taken');
		});

		it('shows a fact at once for a path that was checked and passed', async () => {
			let invalid = false;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => (invalid ? { type: 'typeMismatch' } : null),
			});
			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });

			invalid = true;
			store.reportNative({ a: { type: 'typeMismatch' } });

			await vi.waitFor(() => expect(store.errors.a?.type).toBe('typeMismatch'));
		});

		it('uses a reported fact while the registered control cannot say', async () => {
			let validity: NativeValidity | null | undefined = undefined;
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => validity,
			});
			store.reportNative({ a: { type: 'customError', message: 'Still loading' } });

			expect(await store.validate(['a'])).toEqual({ outcome: 'invalid' });
			expect(store.getFieldError('a')).toBe('Still loading');

			validity = null;

			expect(await store.validate(['a'])).toEqual({ outcome: 'passed' });
		});

		it('does not validate a path that was never checked when a fact is reported', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => ({ type: 'typeMismatch' }),
			});

			store.reportNative({ a: { type: 'typeMismatch' } });
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(store.errors.a).toBeUndefined();
		});

		it('forgets which paths were checked on reset', async () => {
			const store = new FormStore<{ a: string }>({ defaultValues: { a: 'x' } });
			store.register({
				element: document.createElement('div'),
				name: 'a',
				getValue: () => 'x',
				setValue: () => {},
				getValidity: () => ({ type: 'typeMismatch' }),
			});
			await store.validate(['a']);
			store.reset();

			store.reportNative({ a: { type: 'typeMismatch' } });
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(store.errors.a).toBeUndefined();
		});

		it('exposes no warnings', () => {
			expect(new FormStore().getSnapshot().warnings).toEqual({});
		});
	});

	it('keeps an error for a field named __proto__ as an own entry', async () => {
		const store = new FormStore();
		store.register({
			element: document.createElement('div'),
			name: '__proto__',
			rules: { required: 'Required' },
			getValue: () => '',
			setValue: () => {},
		});

		expect(await store.validateAll()).toBe(false);
		expect(Object.hasOwn(store.errors, '__proto__')).toBe(true);
		expect(store.getFieldError('__proto__')).toBe('Required');
		expect(await store.validate(['__proto__'])).toEqual({ outcome: 'invalid' });
		expect(Object.hasOwn(store.errors, '__proto__')).toBe(true);
	});

	it('rewrites the other controls on an overlapping path when a field changes', async () => {
		const store = new FormStore({ defaultValues: { profile: { name: 'Ada' } } });
		let leaf: unknown = 'Ada';
		let parent: unknown = { name: 'Ada' };
		const parentSet = vi.fn((next: unknown) => {
			parent = next;
		});
		store.register({
			element: document.createElement('div'),
			name: 'profile.name',
			getValue: () => leaf,
			setValue: () => {},
		});
		store.register({
			element: document.createElement('div'),
			name: 'profile',
			getValue: () => parent,
			setValue: parentSet,
		});
		parentSet.mockClear();

		leaf = 'Grace';
		await store.handleFieldChange('profile.name');

		expect(parentSet).toHaveBeenLastCalledWith({ name: 'Grace' });
		expect(store.getValues()).toEqual({ profile: { name: 'Grace' } });
	});

	describe('one validation per path at a time', () => {
		function toggle(resolver: Resolver, getValidity?: () => NativeValidity | null) {
			const store = new FormStore<{ on: boolean }>({ mode: 'onChange', resolver });
			let checked = false;
			store.register({
				element: document.createElement('div'),
				name: 'on',
				getValue: () => checked,
				setValue: () => {},
				getValidity,
			});
			checked = true;
			return store;
		}

		it('runs the resolver once when the change lands while the input run is pending', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = toggle(resolver);

			await Promise.all([store.handleFieldChange('on'), store.handleFieldChange('on')]);

			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('runs the resolver once when the change lands after the input run settled', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			const store = toggle(resolver);

			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('runs the resolver once for an unchanged value while a rule error is shown', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: { on: { type: 'min', message: 'Too low' } } }));
			const store = toggle(resolver);

			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(store.errors.on?.type).toBe('min');
			expect(resolver).toHaveBeenCalledTimes(1);
		});

		it('publishes the flipped native validity of an unchanged value without running the resolver again', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: {} }));
			let validity: NativeValidity | null = null;
			const store = toggle(resolver, () => validity);
			await store.handleFieldChange('on');
			resolver.mockClear();

			validity = { type: 'customError' };
			await store.handleFieldChange('on');
			await store.handleFieldChange('on');

			expect(resolver).not.toHaveBeenCalled();
			expect(store.errors.on?.type).toBe('customError');
		});

		it('keeps a resolver message over an unchanged invalid control without running the resolver again', async () => {
			const resolver = vi.fn(async () => ({ values: {}, errors: { on: { type: 'taken', message: 'Taken' } } }));
			const store = toggle(resolver, () => ({ type: 'customError' }));
			await store.handleFieldChange('on');
			resolver.mockClear();

			await store.handleFieldChange('on');

			expect(resolver).not.toHaveBeenCalled();
			expect(store.getFieldError('on')).toBe('Taken');
		});

		it('keeps the later validation result when the earlier one resolves last', async () => {
			const releases: Array<() => void> = [];
			const messages = ['first', 'second'];
			const resolver = vi.fn(async () => {
				const message = messages.shift() ?? 'extra';
				await new Promise<void>((resolve) => releases.push(resolve));
				return { values: {}, errors: { a: { type: 'custom', message } } };
			});
			const store = new FormStore<{ a: string }>({ resolver });

			const first = store.validate(['a']);
			const second = store.validate(['a']);
			releases[1]?.();
			await second;
			releases[0]?.();
			await first;

			expect(store.errors.a?.message).toBe('second');
		});
	});
	describe('disabled controls at submit', () => {
		function register(
			store: FormStore,
			name: string,
			getValue: () => unknown,
			extra: Partial<Parameters<FormStore['register']>[0]> = {},
		) {
			return store.register({
				element: document.createElement('div'),
				name,
				getValue,
				setValue: () => {},
				...extra,
			});
		}

		it('neither validates nor submits a field that is enabled while the resolver is pending', async () => {
			let release: () => void = () => {};
			const gates: Array<Promise<void>> = [new Promise<void>((resolve) => (release = resolve))];
			const rulesResolver = createRulesResolver();
			const resolver: Resolver = async (values, context, options) => {
				await (gates.shift() ?? Promise.resolve());
				return rulesResolver(values, context, options);
			};
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: '' } });
			let nicknameDisabled = true;
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => '', {
				rules: { required: 'Nickname is required' },
				getDisabled: () => nicknameDisabled,
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			const submitted = store.handleSubmit(onValid, onInvalid);
			nicknameDisabled = false;
			release();
			await submitted;

			expect(onInvalid).not.toHaveBeenCalled();
			expect(onValid).toHaveBeenCalledTimes(1);
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada' });
		});

		it('does not race a field that is enabled in a nested microtask during validation', async () => {
			const rulesResolver = createRulesResolver();
			let nicknameDisabled = true;
			const resolver: Resolver = async (values, context, options) => {
				await Promise.resolve().then(() => Promise.resolve());
				nicknameDisabled = false;
				return rulesResolver(values, context, options);
			};
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: '' } });
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => '', {
				rules: { required: 'Nickname is required' },
				getDisabled: () => nicknameDisabled,
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			await store.handleSubmit(onValid, onInvalid);

			expect(onInvalid).not.toHaveBeenCalled();
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada' });
		});

		it('settles in one pass when the resolver toggles a field disabled state', async () => {
			let nicknameDisabled = false;
			const resolver = vi.fn<Resolver>(async (values) => {
				nicknameDisabled = !nicknameDisabled;
				return { values, errors: {} };
			});
			const store = new FormStore({ resolver, defaultValues: { name: 'Ada', nickname: 'Al' } });
			register(store, 'name', () => 'Ada');
			register(store, 'nickname', () => 'Al', { getDisabled: () => nicknameDisabled });
			const onValid = vi.fn();

			await store.handleSubmit(onValid);

			expect(resolver).toHaveBeenCalledTimes(1);
			expect(onValid.mock.calls[0]?.[0]).toEqual({ name: 'Ada', nickname: 'Al' });
		});

		it('checks the native validity of a field that is disabled while the resolver is pending', async () => {
			let release: () => void = () => {};
			const gate = new Promise<void>((resolve) => (release = resolve));
			const resolver: Resolver = async (values) => {
				await gate;
				return { values, errors: {} };
			};
			const store = new FormStore({ resolver });
			let nameDisabled = false;
			register(store, 'name', () => '', {
				getDisabled: () => nameDisabled,
				getValidity: () => ({ type: 'valueMissing', message: 'Required' }),
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			const submitted = store.handleSubmit(onValid, onInvalid);
			nameDisabled = true;
			release();
			await submitted;

			expect(onValid).not.toHaveBeenCalled();
			expect(onInvalid).toHaveBeenCalledTimes(1);
		});

		it('settles a submission whose disabled reader throws', async () => {
			const store = new FormStore();
			const failure = new Error('disabled reader failed');
			register(store, 'a', () => 'x', {
				getDisabled: () => {
					throw failure;
				},
			});
			const onValid = vi.fn();
			const onInvalid = vi.fn();

			await store.handleSubmit(onValid, onInvalid);

			expect(onValid).not.toHaveBeenCalled();
			expect(onInvalid).toHaveBeenCalledWith(expect.anything(), failure);
			expect(store.isSubmitting).toBe(false);
		});

		it('omits several disabled array rows and keeps the others at their index', () => {
			const store = new FormStore({ defaultValues: { rows: ['a', 'b', 'c'] } });
			const disabled = new Set(['rows.0', 'rows.1']);
			for (const [index, value] of ['a', 'b', 'c'].entries()) {
				const name = `rows.${index}`;
				register(store, name, () => value, { getDisabled: () => disabled.has(name) });
			}

			const rows = store.getValues().rows as unknown[];

			expect(Object.keys(rows)).toEqual(['2']);
			expect(rows[2]).toBe('c');
			expect(rows.length).toBe(3);
		});
	});
});
