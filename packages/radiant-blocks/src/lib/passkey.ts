/**
 * The optional script behind the passkey button of `auth`. Import it once, for its effect:
 * `import '@ecopages/radiant-blocks/passkey';`
 *
 * @remarks
 * The button is in the markup, hidden, so a page without this script, or a browser without passkeys, shows no button
 * that does nothing. A press dispatches `rb-auth-passkey` from the button, which bubbles. The script asks for no
 * credential: the listener calls `navigator.credentials` and talks to its server.
 */
declare global {
	interface HTMLElementEventMap {
		'rb-auth-passkey': CustomEvent<null>;
	}
}

const connected = new WeakSet<HTMLElement>();

function connect(button: HTMLElement): void {
	button.hidden = false;
	if (connected.has(button)) return;
	connected.add(button);
	button.addEventListener('click', () => {
		button.dispatchEvent(new CustomEvent('rb-auth-passkey', { bubbles: true, composed: true }));
	});
}

function connectAll(): void {
	for (const button of document.querySelectorAll<HTMLElement>('[data-rb-passkey]')) connect(button);
}

if (typeof document !== 'undefined' && typeof window.PublicKeyCredential === 'function') {
	connectAll();
	new MutationObserver(connectAll).observe(document.documentElement, { childList: true, subtree: true });
}

export {};
