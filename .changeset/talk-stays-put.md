---
'@ecopages/radiant-ui': minor
---

Add the parts of a chat:

- `RuiMessage` and its parts, with no script.
- `RuiAttachment` and its parts, for a file in a message or a form. `state` shows whether it is waiting, uploading, failed or done.
- `RuiConversation`, a log that follows new messages while the reader is at the end and not working in a control inside it, and reads a streamed reply out once it is complete. Its parts, such as `RuiConversationJump`, let you replace the button or leave it out.
- `RuiComposer`, a message form with a growing text field, tools, and send and stop. The text field keeps focus when the reader sends or stops, and stop is there from the moment of sending. Build it from its props, or from parts such as `RuiComposerInput` and `RuiComposerSend`: leave `RuiComposerStop` out in an app that cannot cancel.
- `RuiAttachmentList` and `RuiAttachmentInput`, for the files of a form. They come from the dialog, a drop or a paste. Give the list `upload` and it uploads each one, and holds the form back until they are there. `createAttachmentsController` does the same for a list of your own.

Add `RuiIconArrowUp` and `RuiIconStop`. `StickToBottomController` does not follow while focus is on something inside the scroller, and `unseen` counts every item a render adds at the end, also above a busy one that stays last or a comment the renderer keeps there.

Add `enctype` to `RuiComposer` and `RuiForm`, for a form that sends files without the script.
