import type { JsxRenderable } from '@ecopages/jsx';
import type { DocsCrumb } from '@ecopages/docs-kit/components';
import type { DocsPageLayoutOptions } from '@ecopages/docs-kit/page';
import { RuiChip } from '@ecopages/radiant-ui/chip';
import { LogoMark } from '@/components/logo/logo';
import { radiantUiVersion } from '@/lib/radiant-ui-version';

/** The Radiant UI version beside the header's brand, from wide screens up. */
export const VersionChip = (): JsxRenderable => (
	<RuiChip variant="default" class="max-md:hidden">
		{radiantUiVersion}
	</RuiChip>
);

/** The crumb every breadcrumb trail of the site starts with. */
export const HOME_CRUMB: DocsCrumb = { label: 'Home', href: '/' };

/** What every layout of the site adds to the kit's: the home crumb, the Radiant UI mark and the version chip. */
export const siteLayout = {
	home: HOME_CRUMB,
	slots: { logo: () => <LogoMark />, afterBrand: () => <VersionChip /> },
} satisfies DocsPageLayoutOptions;
