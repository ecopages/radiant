import { readdirSync } from 'node:fs';
import type { JsxRenderable } from '@ecopages/jsx';
import { renderToString } from '@ecopages/jsx/server';
import { RuiButton } from '@ecopages/radiant-ui/button';
import {
	RuiBreadcrumbItem,
	RuiBreadcrumbLink,
	RuiBreadcrumbPage,
	RuiBreadcrumbSeparator,
} from '@ecopages/radiant-ui/breadcrumb/view';
import { describe, expect, it } from 'vitest';
import {
	RbArticle,
	RbArticleAction,
	RbArticleBody,
	RbArticleDetail,
	RbArticleDetails,
	RbArticleHeader,
	RbArticleIntro,
	RbArticleMedia,
} from '../blocks/article/article';
import {
	RbChronicle,
	RbChronicleBody,
	RbChronicleDate,
	RbChronicleEntries,
	RbChronicleEntry,
	RbChronicleFold,
	RbChronicleIntro,
	RbChronicleLabel,
	RbChronicleLabels,
	RbChronicleMedia,
	RbChronicleTitle,
} from '../blocks/chronicle/chronicle';
import {
	RbAuth,
	RbAuthCode,
	RbAuthDivider,
	RbAuthEmailLink,
	RbAuthFooter,
	RbAuthIntro,
	RbAuthMessage,
	RbAuthPasskey,
	RbAuthPassword,
	RbAuthProvider,
} from '../blocks/auth/auth';
import {
	RbComparison,
	RbComparisonCell,
	RbComparisonColumn,
	RbComparisonGroup,
	RbComparisonHead,
	RbComparisonIntro,
	RbComparisonMark,
	RbComparisonRow,
	RbComparisonTable,
} from '../blocks/comparison/comparison';
import {
	RbContact,
	RbContactActions,
	RbContactField,
	RbContactForm,
	RbContactIntro,
	RbContactNote,
	RbContactStatus,
} from '../blocks/contact/contact';
import {
	RbFact,
	RbFactGroup,
	RbFactGroupTitle,
	RbFactList,
	RbFactName,
	RbFactValue,
	RbFacts,
	RbFactsIntro,
} from '../blocks/facts/facts';
import { RbFigure, RbFigureCaption, RbFigureMedia } from '../blocks/figure/figure';
import {
	RbGallery,
	RbGalleryCaption,
	RbGalleryIntro,
	RbGalleryItem,
	RbGalleryItems,
	RbGalleryMedia,
} from '../blocks/gallery/gallery';
import { RbGrid, RbGridIntro, RbGridItem, RbGridItems } from '../blocks/grid/grid';
import {
	RbGridSlider,
	RbGridSliderIntro,
	RbGridSliderItem,
	RbGridSliderTrack,
} from '../blocks/grid-slider/grid-slider';
import { RbHero, RbHeroActions, RbHeroContent, RbHeroIntro, RbHeroMedia, RbHeroNote } from '../blocks/hero/hero';
import { RbInvite, RbInviteAction, RbInviteIntro, RbInviteNote } from '../blocks/invite/invite';
import {
	RbLinkList,
	RbLinkListIntro,
	RbLinkListItem,
	RbLinkListItems,
	RbLinkListLink,
	RbLinkListMedia,
	RbLinkListNote,
	RbLinkListText,
} from '../blocks/link-list/link-list';
import {
	RbListing,
	RbListingCard,
	RbListingCardContent,
	RbListingCardHeader,
	RbListingCardMedia,
	RbListingCardTitle,
	RbListingDetails,
	RbListingGroup,
	RbListingGroupTitle,
	RbListingIntro,
	RbListingItem,
	RbListingItems,
	RbListingLabel,
	RbListingLabels,
	RbListingMedia,
	RbListingMore,
	RbListingSummary,
	RbListingText,
	RbListingTitle,
} from '../blocks/listing/listing';
import { RbLogo, RbLogos, RbLogosItems, RbLogosLabel } from '../blocks/logos/logos';
import { RbNotice, RbNoticeAction, RbNoticeText } from '../blocks/notice/notice';
import {
	RbNumber,
	RbNumberLabel,
	RbNumberValue,
	RbNumbers,
	RbNumbersIntro,
	RbNumbersItems,
} from '../blocks/numbers/numbers';
import {
	RbPageHeader,
	RbPageHeaderActions,
	RbPageHeaderDetail,
	RbPageHeaderDetails,
	RbPageHeaderIntro,
	RbPageHeaderTrail,
} from '../blocks/page-header/page-header';
import {
	RbPageNav,
	RbPageNavGap,
	RbPageNavNext,
	RbPageNavPage,
	RbPageNavPages,
	RbPageNavPrevious,
	RbPageNavStep,
} from '../blocks/page-nav/page-nav';
import {
	RbPeople,
	RbPeopleIntro,
	RbPeopleItems,
	RbPerson,
	RbPersonLink,
	RbPersonLinks,
	RbPersonMedia,
	RbPersonName,
	RbPersonRole,
	RbPersonText,
} from '../blocks/people/people';
import {
	RbPlan,
	RbPlanAction,
	RbPlanBadge,
	RbPlanHeader,
	RbPlanInclude,
	RbPlanIncludes,
	RbPlanName,
	RbPlanPrice,
	RbPlanText,
	RbPlans,
	RbPlansIntro,
	RbPlansItems,
	RbPlansNote,
} from '../blocks/plans/plans';
import {
	RbPoint,
	RbPointMedia,
	RbPointText,
	RbPointTitle,
	RbPoints,
	RbPointsIntro,
	RbPointsItems,
} from '../blocks/points/points';
import {
	RbProfile,
	RbProfileContent,
	RbProfileIntro,
	RbProfileLink,
	RbProfileLinks,
	RbProfileMedia,
} from '../blocks/profile/profile';
import {
	RbQuestion,
	RbQuestionAnswer,
	RbQuestionSummary,
	RbQuestions,
	RbQuestionsIntro,
	RbQuestionsItems,
} from '../blocks/questions/questions';
import {
	RbQuote,
	RbQuoteMedia,
	RbQuoteName,
	RbQuotePerson,
	RbQuoteRole,
	RbQuoteSource,
	RbQuoteText,
	RbQuotes,
	RbQuotesIntro,
	RbQuotesItems,
} from '../blocks/quotes/quotes';
import {
	RbSiteFooter,
	RbSiteFooterAbout,
	RbSiteFooterBrand,
	RbSiteFooterGroup,
	RbSiteFooterGroups,
	RbSiteFooterLink,
	RbSiteFooterLinks,
	RbSiteFooterMain,
	RbSiteFooterNote,
	RbSiteFooterTitle,
} from '../blocks/site-footer/site-footer';
import {
	RbSiteHeader,
	RbSiteHeaderActions,
	RbSiteHeaderBrand,
	RbSiteHeaderLink,
	RbSiteHeaderLinks,
	RbSiteHeaderNav,
} from '../blocks/site-header/site-header';
import { RbSlider, RbSliderIntro, RbSliderItem, RbSliderTrack } from '../blocks/slider/slider';
import {
	RbSpotlight,
	RbSpotlightActions,
	RbSpotlightContent,
	RbSpotlightDetail,
	RbSpotlightDetails,
	RbSpotlightIntro,
	RbSpotlightMedia,
	RbSpotlightQuote,
} from '../blocks/spotlight/spotlight';

/** Each composable block, from its props and written from its parts with the same content. */
const authPassword = { action: '/in', emailLabel: 'Email', passwordLabel: 'Password', submitLabel: 'Go' };
const authCode = { action: '/code', codeLabel: 'Code', submitLabel: 'Go' };
const authLink = { action: '/link', emailLabel: 'Email', submitLabel: 'Send' };

const cases: [block: string, preset: () => JsxRenderable, composed: () => JsxRenderable][] = [
	[
		'article',
		() => (
			<RbArticle
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				details={['Detail']}
				media="Media"
				body="Body"
				action="Action"
			/>
		),
		() => (
			<RbArticle>
				<RbArticleHeader>
					<RbArticleIntro title="Title" eyebrow="Eyebrow" description="Description" />
					<RbArticleDetails>
						<RbArticleDetail>Detail</RbArticleDetail>
					</RbArticleDetails>
				</RbArticleHeader>
				<RbArticleMedia>Media</RbArticleMedia>
				<RbArticleBody>Body</RbArticleBody>
				<RbArticleAction>Action</RbArticleAction>
			</RbArticle>
		),
	],
	[
		'chronicle',
		() => (
			<RbChronicle
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				entries={[
					{
						date: { value: '2025', label: '2025' },
						until: { value: '2026', label: '2026' },
						title: 'Entry',
						body: 'Body',
						fold: 'More',
						media: 'Media',
						labels: ['Label'],
					},
				]}
			/>
		),
		() => (
			<RbChronicle>
				<RbChronicleIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbChronicleEntries>
					<RbChronicleEntry>
						<RbChronicleDate
							date={{ value: '2025', label: '2025' }}
							until={{ value: '2026', label: '2026' }}
						/>
						<RbChronicleTitle>Entry</RbChronicleTitle>
						<RbChronicleBody>
							<RbChronicleFold label="More">Body</RbChronicleFold>
						</RbChronicleBody>
						<RbChronicleMedia>Media</RbChronicleMedia>
						<RbChronicleLabels>
							<RbChronicleLabel>Label</RbChronicleLabel>
						</RbChronicleLabels>
					</RbChronicleEntry>
				</RbChronicleEntries>
			</RbChronicle>
		),
	],
	[
		'auth',
		() => (
			<RbAuth
				title="Title"
				error="Refused"
				success="Sent"
				password={authPassword}
				code={authCode}
				dividerLabel="or"
				emailLink={authLink}
				providers={[{ action: '/provider', label: 'Provider' }]}
				passkey={{ label: 'Passkey' }}
				footer="Footer"
			/>
		),
		() => (
			<RbAuth>
				<RbAuthIntro title="Title" />
				<RbAuthMessage tone="error">Refused</RbAuthMessage>
				<RbAuthMessage tone="success">Sent</RbAuthMessage>
				<RbAuthPassword id="rb-auth-password" {...authPassword} />
				<RbAuthCode id="rb-auth-code" {...authCode} />
				<RbAuthDivider label="or" />
				<RbAuthEmailLink id="rb-auth-email-link" {...authLink} variant="outline" />
				<RbAuthProvider action="/provider" label="Provider" />
				<RbAuthPasskey label="Passkey" />
				<RbAuthFooter>Footer</RbAuthFooter>
			</RbAuth>
		),
	],
	[
		'comparison',
		() => (
			<RbComparison
				title="Title"
				tableLabel="Table"
				featureLabel="Feature"
				yesLabel="Yes"
				noLabel="No"
				columns={['One', 'Two']}
				groups={[{ title: 'Group', rows: [{ label: 'Row', values: [true, 'Words'] }] }]}
			/>
		),
		() => (
			<RbComparison>
				<RbComparisonIntro title="Title" />
				<RbComparisonTable label="Table">
					<RbComparisonHead featureLabel="Feature">
						<RbComparisonColumn>One</RbComparisonColumn>
						<RbComparisonColumn>Two</RbComparisonColumn>
					</RbComparisonHead>
					<RbComparisonGroup title="Group">
						<RbComparisonRow label="Row">
							<RbComparisonCell>
								<RbComparisonMark included label="Yes" />
							</RbComparisonCell>
							<RbComparisonCell>Words</RbComparisonCell>
						</RbComparisonRow>
					</RbComparisonGroup>
				</RbComparisonTable>
			</RbComparison>
		),
	],
	[
		'contact',
		() => (
			<RbContact
				id="write"
				title="Title"
				action="#send"
				nameLabel="Name"
				emailLabel="Email"
				messageLabel="Message"
				submitLabel="Send"
				fields={<input type="hidden" name="from" value="page" />}
				error="Refused"
				status="Sent"
				note="Note"
			/>
		),
		() => (
			<RbContact id="write">
				<RbContactIntro title="Title" />
				<RbContactStatus tone="error">Refused</RbContactStatus>
				<RbContactStatus>Sent</RbContactStatus>
				<RbContactForm action="#send">
					<RbContactField id="write-name" name="name" label="Name" autocomplete="name" required />
					<RbContactField
						id="write-email"
						name="email"
						type="email"
						label="Email"
						autocomplete="email"
						required
					/>
					<RbContactField id="write-message" name="message" label="Message" multiline rows={6} required />
					<input type="hidden" name="from" value="page" />
					<RbContactActions>
						<RuiButton type="submit">Send</RuiButton>
					</RbContactActions>
					<RbContactNote>Note</RbContactNote>
				</RbContactForm>
			</RbContact>
		),
	],
	[
		'facts',
		() => (
			<RbFacts
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				groups={[{ title: 'Group', facts: [{ name: 'Name', value: ['One', 'Two'] }] }]}
			/>
		),
		() => (
			<RbFacts>
				<RbFactsIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbFactGroup>
					<RbFactGroupTitle>Group</RbFactGroupTitle>
					<RbFactList>
						<RbFact>
							<RbFactName>Name</RbFactName>
							<RbFactValue>One</RbFactValue>
							<RbFactValue>Two</RbFactValue>
						</RbFact>
					</RbFactList>
				</RbFactGroup>
			</RbFacts>
		),
	],
	[
		'figure',
		() => <RbFigure align="center" media="Media" caption="Caption" />,
		() => (
			<RbFigure align="center">
				<RbFigureMedia>Media</RbFigureMedia>
				<RbFigureCaption>Caption</RbFigureCaption>
			</RbFigure>
		),
	],
	[
		'gallery',
		() => (
			<RbGallery
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				items={[{ media: 'Media', caption: 'Caption' }]}
			/>
		),
		() => (
			<RbGallery>
				<RbGalleryIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbGalleryItems>
					<RbGalleryItem>
						<RbGalleryMedia>Media</RbGalleryMedia>
						<RbGalleryCaption>Caption</RbGalleryCaption>
					</RbGalleryItem>
				</RbGalleryItems>
			</RbGallery>
		),
	],
	[
		'grid',
		() => <RbGrid title="Title" eyebrow="Eyebrow" description="Description" items={['Item']} />,
		() => (
			<RbGrid>
				<RbGridIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbGridItems>
					<RbGridItem>Item</RbGridItem>
				</RbGridItems>
			</RbGrid>
		),
	],
	[
		'grid-slider',
		() => (
			<RbGridSlider
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				items={['Item']}
				label="Items"
				previousLabel="Back"
				nextLabel="On"
			/>
		),
		() => (
			<RbGridSlider>
				<RbGridSliderIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbGridSliderTrack label="Items" previousLabel="Back" nextLabel="On">
					<RbGridSliderItem>Item</RbGridSliderItem>
				</RbGridSliderTrack>
			</RbGridSlider>
		),
	],
	[
		'hero',
		() => (
			<RbHero
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				actions="Actions"
				note="Note"
				media="Media"
			/>
		),
		() => (
			<RbHero>
				<RbHeroContent>
					<RbHeroIntro title="Title" eyebrow="Eyebrow" description="Description" />
					<RbHeroActions>Actions</RbHeroActions>
					<RbHeroNote>Note</RbHeroNote>
				</RbHeroContent>
				<RbHeroMedia>Media</RbHeroMedia>
			</RbHero>
		),
	],
	[
		'invite',
		() => <RbInvite title="Title" eyebrow="Eyebrow" description="Description" action="Action" note="Note" />,
		() => (
			<RbInvite>
				<RbInviteIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbInviteAction>Action</RbInviteAction>
				<RbInviteNote>Note</RbInviteNote>
			</RbInvite>
		),
	],
	[
		'link-list',
		() => (
			<RbLinkList
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				links={[{ href: '#a', label: 'Link', media: 'Media', note: 'Note' }]}
			/>
		),
		() => (
			<RbLinkList>
				<RbLinkListIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbLinkListItems>
					<RbLinkListItem>
						<RbLinkListMedia>Media</RbLinkListMedia>
						<RbLinkListText>
							<RbLinkListLink href="#a" label="Link" />
							<RbLinkListNote>Note</RbLinkListNote>
						</RbLinkListText>
					</RbLinkListItem>
				</RbLinkListItems>
			</RbLinkList>
		),
	],
	[
		'listing',
		() => (
			<RbListing
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				groups={[
					{
						title: 'Group',
						items: [
							{
								title: 'Item',
								href: '#a',
								details: 'Details',
								summary: 'Summary',
								media: 'Media',
								labels: ['Label'],
							},
						],
					},
				]}
				more="More"
			/>
		),
		() => (
			<RbListing>
				<RbListingIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbListingGroup>
					<RbListingGroupTitle>Group</RbListingGroupTitle>
					<RbListingItems>
						<RbListingItem>
							<RbListingMedia>Media</RbListingMedia>
							<RbListingText>
								<RbListingTitle as="h4" href="#a">
									Item
								</RbListingTitle>
								<RbListingDetails>Details</RbListingDetails>
								<RbListingSummary>Summary</RbListingSummary>
								<RbListingLabels>
									<RbListingLabel>Label</RbListingLabel>
								</RbListingLabels>
							</RbListingText>
						</RbListingItem>
					</RbListingItems>
				</RbListingGroup>
				<RbListingMore>More</RbListingMore>
			</RbListing>
		),
	],
	[
		'listing as cards',
		() => (
			<RbListing
				arrangement="cards"
				items={[
					{
						title: 'Item',
						href: '#a',
						details: 'Details',
						summary: 'Summary',
						media: 'Media',
						labels: ['Label'],
					},
				]}
			/>
		),
		() => (
			<RbListing arrangement="cards">
				<RbListingItems>
					<RbListingCard interactive>
						<RbListingCardMedia>Media</RbListingCardMedia>
						<RbListingCardHeader>
							<RbListingCardTitle href="#a">Item</RbListingCardTitle>
							<RbListingDetails>Details</RbListingDetails>
						</RbListingCardHeader>
						<RbListingCardContent>
							<RbListingSummary>Summary</RbListingSummary>
							<RbListingLabels>
								<RbListingLabel>Label</RbListingLabel>
							</RbListingLabels>
						</RbListingCardContent>
					</RbListingCard>
				</RbListingItems>
			</RbListing>
		),
	],
	[
		'logos',
		() => (
			<RbLogos
				label="Label"
				logos={[
					{ name: 'One', media: 'Media', ratio: 4, href: '#a' },
					{ name: 'Two', media: 'Media' },
				]}
			/>
		),
		() => (
			<RbLogos>
				<RbLogosLabel>Label</RbLogosLabel>
				<RbLogosItems>
					<RbLogo name="One" ratio={4} href="#a">
						Media
					</RbLogo>
					<RbLogo name="Two">Media</RbLogo>
				</RbLogosItems>
			</RbLogos>
		),
	],
	[
		'notice',
		() => <RbNotice text="Text" action="Action" />,
		() => (
			<RbNotice>
				<RbNoticeText>Text</RbNoticeText>
				<RbNoticeAction>Action</RbNoticeAction>
			</RbNotice>
		),
	],
	[
		'numbers',
		() => (
			<RbNumbers
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				numbers={[{ value: '12', label: 'Label' }]}
			/>
		),
		() => (
			<RbNumbers>
				<RbNumbersIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbNumbersItems>
					<RbNumber>
						<RbNumberLabel>Label</RbNumberLabel>
						<RbNumberValue>12</RbNumberValue>
					</RbNumber>
				</RbNumbersItems>
			</RbNumbers>
		),
	],
	[
		'page-header',
		() => (
			<RbPageHeader
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				trailLabel="Trail"
				trail={[{ label: 'Home', href: '#home' }, { label: 'Here' }]}
				details={['Detail']}
				actions="Actions"
			/>
		),
		() => (
			<RbPageHeader>
				<RbPageHeaderTrail label="Trail">
					<RuiBreadcrumbItem>
						<RuiBreadcrumbLink href="#home">Home</RuiBreadcrumbLink>
					</RuiBreadcrumbItem>
					<RuiBreadcrumbSeparator />
					<RuiBreadcrumbItem>
						<RuiBreadcrumbPage>Here</RuiBreadcrumbPage>
					</RuiBreadcrumbItem>
				</RbPageHeaderTrail>
				<RbPageHeaderIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbPageHeaderActions>Actions</RbPageHeaderActions>
				<RbPageHeaderDetails>
					<RbPageHeaderDetail>Detail</RbPageHeaderDetail>
				</RbPageHeaderDetails>
			</RbPageHeader>
		),
	],
	[
		'page-nav',
		() => (
			<RbPageNav
				label="Label"
				previousLabel="Previous"
				nextLabel="Next"
				previous={{ href: '#before', title: 'Before' }}
				next={{ href: '#after', title: 'After' }}
				page={3}
				pageCount={9}
				getHref={(page) => `#${page}`}
				pageLabel={(page) => `Page ${page}`}
			/>
		),
		() => (
			<RbPageNav label="Label">
				<RbPageNavPrevious href="#before" label="Previous">
					Before
				</RbPageNavPrevious>
				<RbPageNavNext href="#after" label="Next">
					After
				</RbPageNavNext>
				<RbPageNavPages>
					<RbPageNavStep direction="previous" href="#2">
						Previous
					</RbPageNavStep>
					<RbPageNavPage href="#1" aria-label="Page 1">
						{1}
					</RbPageNavPage>
					<RbPageNavPage href="#2" aria-label="Page 2">
						{2}
					</RbPageNavPage>
					<RbPageNavPage href="#3" current aria-label="Page 3">
						{3}
					</RbPageNavPage>
					<RbPageNavPage href="#4" aria-label="Page 4">
						{4}
					</RbPageNavPage>
					<RbPageNavGap />
					<RbPageNavPage href="#9" aria-label="Page 9">
						{9}
					</RbPageNavPage>
					<RbPageNavStep direction="next" href="#4">
						Next
					</RbPageNavStep>
				</RbPageNavPages>
			</RbPageNav>
		),
	],
	[
		'people',
		() => (
			<RbPeople
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				people={[
					{
						name: 'Name',
						role: 'Role',
						text: 'Text',
						media: 'Media',
						links: [{ href: '#a', label: 'Link' }],
					},
				]}
			/>
		),
		() => (
			<RbPeople>
				<RbPeopleIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbPeopleItems>
					<RbPerson>
						<RbPersonMedia>Media</RbPersonMedia>
						<RbPersonName>Name</RbPersonName>
						<RbPersonRole>Role</RbPersonRole>
						<RbPersonText>Text</RbPersonText>
						<RbPersonLinks>
							<RbPersonLink href="#a" label="Link" />
						</RbPersonLinks>
					</RbPerson>
				</RbPeopleItems>
			</RbPeople>
		),
	],
	[
		'plans',
		() => (
			<RbPlans
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				plans={[
					{
						name: 'Name',
						price: '12',
						per: 'a month',
						text: 'Text',
						includes: ['One'],
						action: 'Action',
						badge: 'Badge',
					},
				]}
				note="Note"
			/>
		),
		() => (
			<RbPlans>
				<RbPlansIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbPlansItems>
					<RbPlan featured>
						<RbPlanHeader>
							<RbPlanName>Name</RbPlanName>
							<RbPlanBadge>Badge</RbPlanBadge>
							<RbPlanPrice per="a month">12</RbPlanPrice>
							<RbPlanText>Text</RbPlanText>
						</RbPlanHeader>
						<RbPlanIncludes>
							<RbPlanInclude>One</RbPlanInclude>
						</RbPlanIncludes>
						<RbPlanAction>Action</RbPlanAction>
					</RbPlan>
				</RbPlansItems>
				<RbPlansNote>Note</RbPlansNote>
			</RbPlans>
		),
	],
	[
		'points',
		() => (
			<RbPoints
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				arrangement="numbered"
				points={[{ title: 'Point', text: 'Text', media: 'Media' }]}
			/>
		),
		() => (
			<RbPoints>
				<RbPointsIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbPointsItems numbered>
					<RbPoint>
						<RbPointMedia>Media</RbPointMedia>
						<RbPointTitle>Point</RbPointTitle>
						<RbPointText>Text</RbPointText>
					</RbPoint>
				</RbPointsItems>
			</RbPoints>
		),
	],
	[
		'profile',
		() => (
			<RbProfile
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				media="Media"
				body="Body"
				links={[{ href: '#a', label: 'Link' }]}
			/>
		),
		() => (
			<RbProfile>
				<RbProfileMedia>Media</RbProfileMedia>
				<RbProfileContent>
					<RbProfileIntro title="Title" eyebrow="Eyebrow" description="Description" />
					Body
					<RbProfileLinks>
						<RbProfileLink href="#a" label="Link" />
					</RbProfileLinks>
				</RbProfileContent>
			</RbProfile>
		),
	],
	[
		'questions',
		() => (
			<RbQuestions
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				questions={[{ question: 'Question', answer: 'Answer', open: true, id: 'q' }]}
				exclusiveName="group"
			/>
		),
		() => (
			<RbQuestions>
				<RbQuestionsIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbQuestionsItems>
					<RbQuestion id="q" name="group" open>
						<RbQuestionSummary>Question</RbQuestionSummary>
						<RbQuestionAnswer>Answer</RbQuestionAnswer>
					</RbQuestion>
				</RbQuestionsItems>
			</RbQuestions>
		),
	],
	[
		'quotes',
		() => (
			<RbQuotes
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				quotes={[{ text: 'Text', source: 'Name', role: 'Role', media: 'Media', cite: '#a' }]}
			/>
		),
		() => (
			<RbQuotes>
				<RbQuotesIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbQuotesItems>
					<RbQuote>
						<RbQuoteText cite="#a">Text</RbQuoteText>
						<RbQuoteSource>
							<RbQuoteMedia>Media</RbQuoteMedia>
							<RbQuotePerson>
								<RbQuoteName>Name</RbQuoteName>
								<RbQuoteRole>Role</RbQuoteRole>
							</RbQuotePerson>
						</RbQuoteSource>
					</RbQuote>
				</RbQuotesItems>
			</RbQuotes>
		),
	],
	[
		'site-footer',
		() => (
			<RbSiteFooter
				brand="Brand"
				aside="Aside"
				groups={[{ title: 'Group', links: [{ href: '#a', label: 'Link' }] }]}
				note="Note"
			/>
		),
		() => (
			<RbSiteFooter>
				<RbSiteFooterMain>
					<RbSiteFooterAbout>
						<RbSiteFooterBrand>Brand</RbSiteFooterBrand>Aside
					</RbSiteFooterAbout>
					<RbSiteFooterGroups>
						<RbSiteFooterGroup>
							<RbSiteFooterTitle>Group</RbSiteFooterTitle>
							<RbSiteFooterLinks>
								<RbSiteFooterLink href="#a" label="Link" />
							</RbSiteFooterLinks>
						</RbSiteFooterGroup>
					</RbSiteFooterGroups>
				</RbSiteFooterMain>
				<RbSiteFooterNote>Note</RbSiteFooterNote>
			</RbSiteFooter>
		),
	],
	[
		'site-header',
		() => (
			<RbSiteHeader brand="Brand" links={[{ href: '#a', label: 'Link' }]} linksLabel="Main" actions="Actions" />
		),
		() => (
			<RbSiteHeader>
				<RbSiteHeaderBrand>Brand</RbSiteHeaderBrand>
				<RbSiteHeaderNav aria-label="Main">
					<RbSiteHeaderLinks>
						<RbSiteHeaderLink href="#a" label="Link" />
					</RbSiteHeaderLinks>
				</RbSiteHeaderNav>
				<RbSiteHeaderActions>Actions</RbSiteHeaderActions>
			</RbSiteHeader>
		),
	],
	[
		'slider',
		() => (
			<RbSlider
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				items={['Item']}
				label="Items"
				previousLabel="Back"
				nextLabel="On"
			/>
		),
		() => (
			<RbSlider>
				<RbSliderIntro title="Title" eyebrow="Eyebrow" description="Description" />
				<RbSliderTrack label="Items" previousLabel="Back" nextLabel="On">
					<RbSliderItem>Item</RbSliderItem>
				</RbSliderTrack>
			</RbSlider>
		),
	],
	[
		'spotlight',
		() => (
			<RbSpotlight
				title="Title"
				eyebrow="Eyebrow"
				description="Description"
				media="Media"
				details={['Detail']}
				body="Body"
				quote={{ text: 'Quote', source: 'Source' }}
				actions="Actions"
			/>
		),
		() => (
			<RbSpotlight>
				<RbSpotlightMedia>Media</RbSpotlightMedia>
				<RbSpotlightContent>
					<RbSpotlightIntro title="Title" eyebrow="Eyebrow" description="Description" />
					<RbSpotlightDetails>
						<RbSpotlightDetail>Detail</RbSpotlightDetail>
					</RbSpotlightDetails>
					Body<RbSpotlightQuote source="Source">Quote</RbSpotlightQuote>
					<RbSpotlightActions>Actions</RbSpotlightActions>
				</RbSpotlightContent>
			</RbSpotlight>
		),
	],
];

describe('the preset of a block is its parts written out', () => {
	it('covers every block that has parts', () => {
		const composable = readdirSync(new URL('../blocks/', import.meta.url)).filter((block) => block !== 'prose');
		expect([...new Set(cases.map(([block]) => block.split(' ')[0]))].toSorted()).toEqual(composable.toSorted());
	});

	it.each(cases)('%s', (_block, preset, composed) => {
		expect(renderToString(composed())).toBe(renderToString(preset()));
	});
});
