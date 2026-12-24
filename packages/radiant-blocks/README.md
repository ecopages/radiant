# @ecopages/radiant-blocks

Page sections built with [`@ecopages/radiant-ui`](../radiant-ui/README.md): a hero, a list of posts, a page footer. A block takes your content as props, follows your theme, fits the width it is given and works without a script.

## Install

```bash
pnpm add @ecopages/radiant-blocks @ecopages/radiant-ui @ecopages/jsx
```

## Use

Each block has its own entry and stylesheet. There is no root entry, because a page needs a few blocks, never all of them.

```tsx
import { RbHero } from '@ecopages/radiant-blocks/hero';
import { RuiButton } from '@ecopages/radiant-ui/button';

<RbHero
	title="Clay, slowly"
	description="Evening classes for people who have never touched a wheel."
	actions={<RuiButton href="/classes">See the classes</RuiButton>}
/>;
```

```css
@import '@ecopages/radiant-ui/themes/default';
@import '@ecopages/radiant-ui/styles.css';
@import '@ecopages/radiant-blocks/hero/styles.css';
```

To load only what a page uses, read `@ecopages/radiant-blocks/style-dependencies`. It lists, for each block, the components it renders and the stylesheets it needs, in cascade order:

```json
{ "blocks": { "hero": { "components": ["heading"], "styles": ["…", "@ecopages/radiant-blocks/hero/styles.css"] } } }
```

Every block except `prose` also exports its parts, such as `RbPlan` and `RbHeroContent`. The props form is a preset built from them; write the parts yourself when you need something the props do not cover:

```tsx
<RbHero>
	<RbHeroContent>
		<RbHeroIntro title="Clay, slowly" />
		<p>Three places left this term.</p>
	</RbHeroContent>
</RbHero>
```

Where a preset takes `children`, you wrote the parts. That is why the longer text of `article`, `profile` and `spotlight` is the `body` prop.

Each part takes the native props of the element it draws, and `class`. Their types are exported by each block: `RbPartProps`, `RbIntroProps`, `RbIntroPartProps` and, for the two sliders, `RbTrackProps`.

An intro part, such as `RbHeroIntro`, draws the eyebrow, title and description in that order, and takes `titleId` for `aria-labelledby`. To put them in another order or to add to them, write a [`RuiHeading`](../radiant-ui/README.md) with its parts in its place:

```tsx
<RbHeroContent>
	<RuiHeading size="xl">
		<RuiHeadingTitle as="h1">Clay, slowly</RuiHeadingTitle>
		<RuiHeadingEyebrow>Evening classes</RuiHeadingEyebrow>
	</RuiHeading>
</RbHeroContent>
```

`align="center"` on a block centers its heading and whatever you write in it.

## The contract

Every block keeps these rules, and `src/contract` tests each of them on every story of every block.

- It is a function of typed props. It returns one root element, or nothing when it has nothing to show.
- Native props and `class` go to the root.
- Media is content, such as an `<img>` or your framework's image component, not an address.
- The page chooses the heading level. No text is built in, so nothing needs translating.
- A part that is left out leaves no gap.
- The root has no outer margin. The page sets the space between blocks and the width.
- It responds to its own container, not to the window.
- It reads theme roles only, never a color of its own, and uses logical properties, so it mirrors from right to left.
- Every custom property it reads is `--rb-<block>-*` and is documented with `@cssprop`.
- It uses only components without a custom element, so the page is complete without a script. Two scripts are optional: `@ecopages/radiant-blocks/arrows` shows the arrow buttons of `slider` and `grid-slider`, and `@ecopages/radiant-blocks/passkey` the passkey button of `auth`.

## Add a block

1. Check that a prop on an existing block is not enough. A block is a new arrangement of content, not a new subject: posts, books and events are all a listing.
2. Write the stories first, in `src/blocks/<name>/<name>.stories.tsx`, for two different kinds of site. They are also the cases the contract is tested on, so describe them with `args` and not `render`, and list `align` in `argTypes` when the block takes it.
3. Write `<name>.tsx` and `index.ts`. Export its parts and build the props form only from them, and add a `Composed` story. Start from `RbRootProps`, `RbIntroProps` and `RbPartProps` in `src/lib/block-props.ts`, and open with `Intro` when the block has a heading. Give every part the native props of its element, and add the block to `src/contract/presets.ssr.test.tsx`.
4. Write `<name>.css` as plain CSS, since nothing compiles it.
5. Run `pnpm run generate:exports`, which writes the package's exports and the style manifest.
6. Look at it in Storybook (`pnpm dev:ui` in the repository root), in two themes, light and dark, at a narrow and a wide width.
7. Add a changeset.

### What the shared tests check

- One root that takes `id`, `class` and `data-*`, with no script and no custom element in the server's HTML
- No outer margin, and the full width of its container
- No accessibility violation, in light and in dark
- Nothing wider than a 320px container, in either direction, except what a row of items scrolls to
- The same layout mirrored from right to left
- Text on the side `align` says. A row that scrolls starts at the start
- Class and property names, documented properties, theme roles only, and no window width in the stylesheet

Test the rest in the block's own test: anything that opens, counts or is left out.

## Scripts

| Script               | What it does                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm run build:lib` | Generates the exports, builds `dist` and checks the package.                             |
| `pnpm run test`      | The contract and the blocks' own tests. Needs `build:lib` of the packages it depends on. |
| `pnpm run typecheck` | Checks the types.                                                                        |
