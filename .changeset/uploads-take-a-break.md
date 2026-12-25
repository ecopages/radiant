---
'@ecopages/radiant-ui': minor
---

Uploads can be stopped. `RuiAttachmentList` and `RuiFileUpload` show a button for it beside the remove button of each file that uploads. The file stays, holds the form back, and has a button to try again.

- `startUploads({ signal })` stops the uploads it started when `signal` is aborted, such as on `rui-stop` of a composer. Their files wait again, and it gives `false`. Each call has its own promise.
- `AttachmentsController` has `stop(id)`, and `retry(id)` also starts a stopped file.
- `RuiAttachmentStop` and `RuiAttachmentRemove` are the buttons, for a list of your own.
- `AttachmentState` and `RuiAttachmentState` have a new value, `stopped`. Add it where your code handles every state. `uploadTexts` takes `stop` and `stopped` for other languages.
