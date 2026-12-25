---
'@ecopages/radiant-ui': patch
---

Uploads can be stopped. `RuiAttachmentList` and `RuiFileUpload` show a button for it beside the remove button of each file that uploads. The file stays, holds the form back, and has a button to try again.

- With `manual`, `startUploads({ signal })` stops the uploads it started when `signal` is aborted, such as on `rui-stop` of a composer. Their files wait again, and it gives `false`. Each call has its own promise.
- With `manual`, the uploads of a `startUploads()` no longer start again when the element comes back to the page. They wait for the next call.
- `AttachmentsController` has `stop(id)`, and `retry(id)` also starts a stopped file.
- `RuiAttachmentStop`, `RuiAttachmentRetry` and `RuiAttachmentRemove` are the buttons, for a list of your own.
- `AttachmentState` and `RuiAttachmentState` have a new value, `stopped`. Add it where your code handles every state, and where it looks for `error` to offer another try.
- `RuiUploadTexts` has two new words, `stop` and `stopped`. A translated app adds them to `uploadTexts`, or shows them in English. Code that types a full `RuiUploadTexts` does not compile without them.
- `RuiAttachment` styles its buttons with those of `RuiButton`. If you import the styles of each component, add `@ecopages/radiant-ui/button/styles.css` when you use the new buttons.
