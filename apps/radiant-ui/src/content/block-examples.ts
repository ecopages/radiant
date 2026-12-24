import type { JsxRenderable } from '@ecopages/jsx';
import { SiteHeaderExample } from './blocks/page/site-header.default';
import { SiteHeaderWithActions } from './blocks/page/site-header.with-actions';
import { HeroExample } from './blocks/page/hero.default';
import { HeroBesideAPicture } from './blocks/page/hero.beside-a-picture';
import { HeroCentered } from './blocks/page/hero.centered';
import { NoticeExample } from './blocks/page/notice.default';
import { NoticeInThePage } from './blocks/page/notice.in-the-page';
import { InviteExample } from './blocks/page/invite.default';
import { InviteWithAForm } from './blocks/page/invite.with-a-form';
import { InviteClosingAPage } from './blocks/page/invite.closing-a-page';
import { ContactExample } from './blocks/forms/contact.default';
import { ContactRefused } from './blocks/forms/contact.refused';
import { AuthExample } from './blocks/forms/auth.default';
import { AuthSignUp } from './blocks/forms/auth.sign-up';
import { AuthCode } from './blocks/forms/auth.code';
import { ComparisonExample } from './blocks/showcase/comparison.default';
import { PageHeaderExample } from './blocks/page/page-header.default';
import { PageHeaderCentered } from './blocks/page/page-header.centered';
import { SiteFooterExample } from './blocks/page/site-footer.default';
import { SiteFooterOneLine } from './blocks/page/site-footer.one-line';
import { ArticleExample } from './blocks/writing/article.default';
import { ArticleAProduct } from './blocks/writing/article.a-product';
import { ProseExample } from './blocks/writing/prose.default';
import { FigureExample } from './blocks/writing/figure.default';
import { GalleryExample } from './blocks/writing/gallery.default';
import { ListingExample } from './blocks/lists/listing.default';
import { ListingAsCards } from './blocks/lists/listing.as-cards';
import { ListingEvents } from './blocks/lists/listing.events';
import { PageNavExample } from './blocks/lists/page-nav.default';
import { PageNavNumbered } from './blocks/lists/page-nav.numbered';
import { LinkListExample } from './blocks/lists/link-list.default';
import { LinkListCentered } from './blocks/lists/link-list.centered';
import { ChronicleExample } from './blocks/lists/chronicle.default';
import { ChronicleAChangelog } from './blocks/lists/chronicle.a-changelog';
import { FactsExample } from './blocks/lists/facts.default';
import { FactsInGroups } from './blocks/lists/facts.in-groups';
import { QuestionsExample } from './blocks/lists/questions.default';
import { QuestionsOneOpenAtATime } from './blocks/lists/questions.one-open-at-a-time';
import { GridExample } from './blocks/layout/grid.default';
import { GridNarrowColumns } from './blocks/layout/grid.narrow-columns';
import { SliderExample } from './blocks/layout/slider.default';
import { SliderPictures } from './blocks/layout/slider.pictures';
import { GridSliderExample } from './blocks/layout/grid-slider.default';
import { GridSliderCentered } from './blocks/layout/grid-slider.centered';
import { ProfileExample } from './blocks/people/profile.default';
import { ProfileCentered } from './blocks/people/profile.centered';
import { PeopleExample } from './blocks/people/people.default';
import { PeopleWithAvatars } from './blocks/people/people.with-avatars';
import { QuotesExample } from './blocks/people/quotes.default';
import { QuotesSeveralQuotes } from './blocks/people/quotes.several-quotes';
import { LogosExample } from './blocks/people/logos.default';
import { LogosLinkedAndCentered } from './blocks/people/logos.linked-and-centered';
import { SpotlightExample } from './blocks/showcase/spotlight.default';
import { SpotlightPictureAtTheEnd } from './blocks/showcase/spotlight.picture-at-the-end';
import { PointsExample } from './blocks/showcase/points.default';
import { PointsStepsInOrder } from './blocks/showcase/points.steps-in-order';
import { PointsWithIcons } from './blocks/showcase/points.with-icons';
import { NumbersExample } from './blocks/showcase/numbers.default';
import { NumbersWithATitle } from './blocks/showcase/numbers.with-a-title';
import { PlansExample } from './blocks/showcase/plans.default';
import { PlansOnePrice } from './blocks/showcase/plans.one-price';
import { PlansComposed } from './blocks/showcase/plans.composed';
import { PageNavComposed } from './blocks/lists/page-nav.composed';
import { PageHeaderComposed } from './blocks/page/page-header.composed';
import { ComparisonComposed } from './blocks/showcase/comparison.composed';
import { AuthComposed } from './blocks/forms/auth.composed';
import { ContactComposed } from './blocks/forms/contact.composed';
import { HeroComposed } from './blocks/page/hero.composed';
import { ArticleComposed } from './blocks/writing/article.composed';
import { ChronicleComposed } from './blocks/lists/chronicle.composed';
import { FactsComposed } from './blocks/lists/facts.composed';
import { FigureComposed } from './blocks/writing/figure.composed';
import { GalleryComposed } from './blocks/writing/gallery.composed';
import { GridComposed } from './blocks/layout/grid.composed';
import { GridSliderComposed } from './blocks/layout/grid-slider.composed';
import { InviteComposed } from './blocks/page/invite.composed';
import { LinkListComposed } from './blocks/lists/link-list.composed';
import { ListingComposed } from './blocks/lists/listing.composed';
import { ListingComposedCards } from './blocks/lists/listing.composed-cards';
import { ListingComposedGroups } from './blocks/lists/listing.composed-groups';
import { LogosComposed } from './blocks/people/logos.composed';
import { NoticeComposed } from './blocks/page/notice.composed';
import { NumbersComposed } from './blocks/showcase/numbers.composed';
import { PeopleComposed } from './blocks/people/people.composed';
import { PointsComposed } from './blocks/showcase/points.composed';
import { ProfileComposed } from './blocks/people/profile.composed';
import { QuestionsComposed } from './blocks/lists/questions.composed';
import { QuotesComposed } from './blocks/people/quotes.composed';
import { SiteFooterComposed } from './blocks/page/site-footer.composed';
import { SiteHeaderComposed } from './blocks/page/site-header.composed';
import { SliderComposed } from './blocks/layout/slider.composed';
import { SpotlightComposed } from './blocks/showcase/spotlight.composed';

/**
 * The examples of each block, by the block's name and the example's. The first one is the block's preview.
 *
 * @remarks
 * Each lives in `blocks/<section>/<block>.<example>.tsx`, and the page shows that file as its code, so the two cannot
 * differ.
 */
export const BLOCK_EXAMPLES: Readonly<Record<string, Readonly<Record<string, () => JsxRenderable>>>> = {
	'site-header': { default: SiteHeaderExample, 'with-actions': SiteHeaderWithActions, composed: SiteHeaderComposed },
	hero: {
		default: HeroExample,
		'beside-a-picture': HeroBesideAPicture,
		centered: HeroCentered,
		composed: HeroComposed,
	},
	notice: { default: NoticeExample, 'in-the-page': NoticeInThePage, composed: NoticeComposed },
	invite: {
		default: InviteExample,
		'with-a-form': InviteWithAForm,
		'closing-a-page': InviteClosingAPage,
		composed: InviteComposed,
	},
	'site-footer': { default: SiteFooterExample, 'one-line': SiteFooterOneLine, composed: SiteFooterComposed },
	'page-header': { default: PageHeaderExample, centered: PageHeaderCentered, composed: PageHeaderComposed },
	comparison: { default: ComparisonExample, composed: ComparisonComposed },
	auth: { default: AuthExample, 'sign-up': AuthSignUp, code: AuthCode, composed: AuthComposed },
	contact: { default: ContactExample, refused: ContactRefused, composed: ContactComposed },
	article: { default: ArticleExample, 'a-product': ArticleAProduct, composed: ArticleComposed },
	prose: { default: ProseExample },
	figure: { default: FigureExample, composed: FigureComposed },
	gallery: { default: GalleryExample, composed: GalleryComposed },
	listing: {
		default: ListingExample,
		'as-cards': ListingAsCards,
		events: ListingEvents,
		composed: ListingComposed,
		'composed-cards': ListingComposedCards,
		'composed-groups': ListingComposedGroups,
	},
	'link-list': { default: LinkListExample, centered: LinkListCentered, composed: LinkListComposed },
	chronicle: { default: ChronicleExample, 'a-changelog': ChronicleAChangelog, composed: ChronicleComposed },
	facts: { default: FactsExample, 'in-groups': FactsInGroups, composed: FactsComposed },
	questions: {
		default: QuestionsExample,
		'one-open-at-a-time': QuestionsOneOpenAtATime,
		composed: QuestionsComposed,
	},
	'page-nav': { default: PageNavExample, numbered: PageNavNumbered, composed: PageNavComposed },
	grid: { default: GridExample, 'narrow-columns': GridNarrowColumns, composed: GridComposed },
	slider: { default: SliderExample, pictures: SliderPictures, composed: SliderComposed },
	'grid-slider': { default: GridSliderExample, centered: GridSliderCentered, composed: GridSliderComposed },
	profile: { default: ProfileExample, centered: ProfileCentered, composed: ProfileComposed },
	people: { default: PeopleExample, 'with-avatars': PeopleWithAvatars, composed: PeopleComposed },
	quotes: { default: QuotesExample, 'several-quotes': QuotesSeveralQuotes, composed: QuotesComposed },
	logos: { default: LogosExample, 'linked-and-centered': LogosLinkedAndCentered, composed: LogosComposed },
	spotlight: {
		default: SpotlightExample,
		'picture-at-the-end': SpotlightPictureAtTheEnd,
		composed: SpotlightComposed,
	},
	points: {
		default: PointsExample,
		'steps-in-order': PointsStepsInOrder,
		'with-icons': PointsWithIcons,
		composed: PointsComposed,
	},
	numbers: { default: NumbersExample, 'with-a-title': NumbersWithATitle, composed: NumbersComposed },
	plans: { default: PlansExample, 'one-price': PlansOnePrice, composed: PlansComposed },
};
