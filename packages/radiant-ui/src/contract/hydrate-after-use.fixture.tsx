import type { JsxRenderable } from '@ecopages/jsx';
import { RuiAttachmentInput, RuiAttachmentList } from '@/components/ui/attachment-list';
import { RuiComposer, type RuiComposerProps } from '@/components/ui/composer';
import {
	RuiConversation,
	RuiConversationJump,
	RuiConversationMessages,
	RuiConversationScroller,
} from '@/components/ui/conversation';
import { RuiFileUpload } from '@/components/ui/file-upload';
import { RuiMessage } from '@/components/ui/message';

export const composerView = (props: RuiComposerProps = {}): JsxRenderable => (
	<main title="App">
		<RuiComposer
			{...props}
			label="Message"
			attachments={<RuiAttachmentList maxFiles={2} />}
			tools={<RuiAttachmentInput label="Add files" name="files" multiple />}
		/>
	</main>
);

const Messages = () => (
	<>
		<RuiMessage>
			<input name="note" aria-label="Note" />
		</RuiMessage>
		<RuiMessage>
			<div style="height: 400px">Hi</div>
		</RuiMessage>
	</>
);

/** Views of an app that hold elements of the kit. */
export const views = {
	composer: () => composerView(),
	'composer-error': () => composerView({ status: 'error', error: 'Offline.' }),
	'file-upload': () => (
		<main title="App">
			<RuiFileUpload name="files" multiple maxFiles={2}>
				Drop
			</RuiFileUpload>
		</main>
	),
	conversation: () => (
		<main title="App">
			<RuiConversation label="Support" style="height: 100px">
				<Messages />
			</RuiConversation>
		</main>
	),
	'conversation-parts': () => (
		<main title="App">
			<RuiConversation style="height: 100px">
				<RuiConversationScroller label="Support">
					<RuiConversationMessages>
						<Messages />
					</RuiConversationMessages>
				</RuiConversationScroller>
				<RuiConversationJump />
			</RuiConversation>
		</main>
	),
	'conversation-without-jump': () => (
		<main title="App">
			<RuiConversation style="height: 100px">
				<RuiConversationScroller label="Support">
					<RuiConversationMessages>
						<Messages />
					</RuiConversationMessages>
				</RuiConversationScroller>
			</RuiConversation>
		</main>
	),
} satisfies Record<string, () => JsxRenderable>;
