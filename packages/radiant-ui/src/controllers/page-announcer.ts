import { AnnouncerController } from './announcer-controller';

/**
 * Announces for elements that come and go, or that arrive with their news, from live regions that belong to the page.
 *
 * @remarks
 * A screen reader ignores a live region that is inserted with its text, so an element that is created with an outcome
 * cannot carry its own. Call `prepare()` when such an element connects: the regions are then ready before the news.
 *
 * They sit at the end of the body, where a `ModalController` leaves them active, and move back there after a client
 * navigation replaced the body. A native modal dialog turns off all that is outside it, so while one is open they are in it.
 */
export const pageAnnouncer = new AnnouncerController({
	getContainer: () => Array.from(document.querySelectorAll<HTMLElement>('dialog:modal')).at(-1) ?? document.body,
});
