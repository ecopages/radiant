import { createRoot } from '@ecopages/jsx/client';
import { userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it } from 'vitest';
import type { JsxRenderable } from '@ecopages/jsx';
import './contract.css';
import '@ecopages/radiant-ui/card/styles.css';
import '@ecopages/radiant-ui/heading/styles.css';
import '@ecopages/radiant-ui/headline/styles.css';
import '../blocks/gallery/gallery.css';
import { RbGallery, RbGalleryCaption, RbGalleryItem, RbGalleryItems, RbGalleryMedia } from '../blocks/gallery/gallery';
import '../blocks/hero/hero.css';
import { RbHero, RbHeroContent, RbHeroIntro } from '../blocks/hero/hero';
import '../blocks/link-list/link-list.css';
import {
	RbLinkList,
	RbLinkListItem,
	RbLinkListItems,
	RbLinkListLink,
	RbLinkListText,
} from '../blocks/link-list/link-list';
import '../blocks/listing/listing.css';
import {
	RbListing,
	RbListingCard,
	RbListingCardContent,
	RbListingCardHeader,
	RbListingCardTitle,
	RbListingItem,
	RbListingItems,
	RbListingText,
	RbListingTitle,
} from '../blocks/listing/listing';
import '../blocks/numbers/numbers.css';
import { RbNumber, RbNumberLabel, RbNumberValue, RbNumbers, RbNumbersItems } from '../blocks/numbers/numbers';
import '../blocks/points/points.css';
import { RbPoint, RbPoints, RbPointsItems } from '../blocks/points/points';
import '../blocks/profile/profile.css';
import { RbProfile, RbProfileContent, RbProfileMedia } from '../blocks/profile/profile';
import '../blocks/site-footer/site-footer.css';
import {
	RbSiteFooter,
	RbSiteFooterAbout,
	RbSiteFooterGroups,
	RbSiteFooterMain,
} from '../blocks/site-footer/site-footer';
import '../blocks/spotlight/spotlight.css';
import { RbSpotlight, RbSpotlightContent, RbSpotlightMedia } from '../blocks/spotlight/spotlight';

describe('blocks written from their parts', () => {
	afterEach(() => document.body.replaceChildren());

	function mount(view: JsxRenderable) {
		const page = document.createElement('main');
		page.style.inlineSize = '1100px';
		page.className = 'light';
		document.body.append(page);
		createRoot(page).render(view);
		return page;
	}

	const box = (page: Element, selector: string) => page.querySelector(selector)!.getBoundingClientRect();

	/** What a click in the middle of an element reaches. */
	function hit(element: Element) {
		const { left, top, width, height } = element.getBoundingClientRect();
		return document.elementFromPoint(left + width / 2, top + height / 2);
	}

	it('lets the reader use what is added to a listing item and to a card', () => {
		const page = mount(
			<div>
				<RbListing>
					<RbListingItems>
						<RbListingItem>
							<RbListingText>
								<RbListingTitle href="#title">Title</RbListingTitle>
								<p>
									<a href="#more">More</a> <button type="button">Save</button>
								</p>
							</RbListingText>
						</RbListingItem>
					</RbListingItems>
				</RbListing>
				<RbListing arrangement="cards">
					<RbListingItems>
						<RbListingCard>
							<RbListingCardHeader>
								<RbListingCardTitle href="#card">Card</RbListingCardTitle>
							</RbListingCardHeader>
							<RbListingCardContent>
								<a href="#care">Care</a>
							</RbListingCardContent>
						</RbListingCard>
					</RbListingItems>
				</RbListing>
				<RbLinkList>
					<RbLinkListItems>
						<RbLinkListItem>
							<RbLinkListText>
								<RbLinkListLink href="#link" label="Link" />
							</RbLinkListText>
							<button type="button">Copy</button>
						</RbLinkListItem>
					</RbLinkListItems>
				</RbLinkList>
			</div>,
		);
		for (const added of page.querySelectorAll('a[href="#more"], a[href="#care"], button')) {
			expect(hit(added), added.textContent!).toBe(added);
		}
	});

	it.each([false, true])('draws one focus ring around a composed card, interactive: %s', async (interactive) => {
		const page = mount(
			<RbListing arrangement="cards">
				<RbListingItems>
					<RbListingCard interactive={interactive}>
						<RbListingCardHeader>
							<RbListingCardTitle href="#card">Card</RbListingCardTitle>
						</RbListingCardHeader>
					</RbListingCard>
				</RbListingItems>
			</RbListing>,
		);
		await userEvent.tab();
		expect(document.activeElement).toBe(page.querySelector('a'));
		const link = getComputedStyle(page.querySelector('a')!, '::after').outlineStyle;
		const card = getComputedStyle(page.querySelector('li')!).outlineStyle;
		expect([link, card]).toEqual(interactive ? ['none', 'solid'] : ['solid', 'none']);
	});

	it.each(['start', 'end'] as const)(
		'puts the spotlight picture at the %s, however the parts are written',
		(side) => {
			for (const mediaFirst of [true, false]) {
				const media = <RbSpotlightMedia>Media</RbSpotlightMedia>;
				const content = <RbSpotlightContent>Content</RbSpotlightContent>;
				const page = mount(
					<RbSpotlight mediaSide={side}>{mediaFirst ? [media, content] : [content, media]}</RbSpotlight>,
				);
				const before = box(page, '.rb-spotlight__media').left < box(page, '.rb-spotlight__content').left;
				expect(before, `media first: ${mediaFirst}`).toBe(side === 'start');
				page.remove();
			}
		},
	);

	it('gives a spotlight without a picture the whole width', () => {
		const page = mount(
			<RbSpotlight mediaSide="end">
				<RbSpotlightContent>Content</RbSpotlightContent>
			</RbSpotlight>,
		);
		expect(box(page, '.rb-spotlight__content').width).toBe(1100);
	});

	it('keeps the portrait column for the portrait when it is written after the text', () => {
		const page = mount(
			<RbProfile>
				<RbProfileContent>Content</RbProfileContent>
				<RbProfileMedia>Media</RbProfileMedia>
			</RbProfile>,
		);
		expect(box(page, '.rb-profile__media').width).toBe(160);
		expect(box(page, '.rb-profile__content').width).toBeGreaterThan(800);
		expect(box(page, '.rb-profile__content').left).toBeLessThan(box(page, '.rb-profile__media').left);
	});

	it('gives profile text without a portrait the whole width', () => {
		const page = mount(
			<RbProfile>
				<RbProfileContent>Content</RbProfileContent>
			</RbProfile>,
		);
		expect(box(page, '.rb-profile__content').width).toBe(1100);
	});

	it('gives the footer groups the wide column, written before or after the brand', () => {
		for (const groupsFirst of [false, true]) {
			const about = <RbSiteFooterAbout>About</RbSiteFooterAbout>;
			const groups = <RbSiteFooterGroups>Groups</RbSiteFooterGroups>;
			const page = mount(
				<RbSiteFooter>
					<RbSiteFooterMain>{groupsFirst ? [groups, about] : [about, groups]}</RbSiteFooterMain>
				</RbSiteFooter>,
			);
			expect(box(page, '.rb-site-footer__groups').width, `groups first: ${groupsFirst}`).toBeGreaterThan(600);
			page.remove();
		}
	});

	it('gives footer groups without a brand the whole width', () => {
		const page = mount(
			<RbSiteFooter>
				<RbSiteFooterMain>
					<RbSiteFooterGroups>Groups</RbSiteFooterGroups>
				</RbSiteFooterMain>
			</RbSiteFooter>,
		);
		expect(box(page, '.rb-site-footer__groups').width).toBe(1100);
	});

	it.each([false, true])('separates a gallery caption from its picture, caption first: %s', (captionFirst) => {
		const media = <RbGalleryMedia>Media</RbGalleryMedia>;
		const caption = <RbGalleryCaption>Caption</RbGalleryCaption>;
		const page = mount(
			<RbGallery>
				<RbGalleryItems>
					<RbGalleryItem>{captionFirst ? [caption, media] : [media, caption]}</RbGalleryItem>
				</RbGalleryItems>
			</RbGallery>,
		);
		const [above, below] = captionFirst ? ['caption', 'media'] : ['media', 'caption'];
		const space = box(page, `.rb-gallery__${below}`).top - box(page, `.rb-gallery__${above}`).bottom;
		expect(space).toBeGreaterThan(0);
	});

	it('sizes the hero title wherever its intro is in the content', () => {
		const page = mount(
			<div>
				<RbHero>
					<RbHeroContent>
						<RbHeroIntro title="Direct" />
					</RbHeroContent>
				</RbHero>
				<RbHero>
					<RbHeroContent>
						<div>
							<RbHeroIntro title="Wrapped" />
						</div>
					</RbHeroContent>
				</RbHero>
			</div>,
		);
		const [direct, wrapped] = Array.from(page.querySelectorAll('h1'), (title) => getComputedStyle(title).fontSize);
		expect(wrapped).toBe(direct);
	});

	it('shows a figure above its label, and what is added after them', () => {
		const page = mount(
			<RbNumbers>
				<RbNumbersItems>
					<RbNumber>
						<RbNumberLabel>Label</RbNumberLabel>
						<RbNumberValue>12</RbNumberValue>
						<dd>Since May</dd>
					</RbNumber>
				</RbNumbersItems>
			</RbNumbers>,
		);
		const top = (selector: string) => box(page, selector).top;
		expect(top('.rb-numbers__value')).toBeLessThan(top('dt'));
		expect(top('dt')).toBeLessThan(top('dd:not([class])'));
	});

	it('counts numbered points from `start`', () => {
		const page = mount(
			<RbPoints>
				<RbPointsItems numbered start={4}>
					<RbPoint>Fourth</RbPoint>
				</RbPointsItems>
			</RbPoints>,
		);
		const list = page.querySelector('ol')!;
		expect(list.start).toBe(4);
		expect(getComputedStyle(list).counterReset).toBe('rb-point 3');
	});
});
