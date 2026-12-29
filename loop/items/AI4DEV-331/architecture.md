# Design: the Your files button and page (phone)

## State
`DiscoveryPanel` stays the one owner of what covers the chat. It changes in two places:

- a new kind, `{ kind: "files" }`
- the file kind becomes `{ kind: "file"; key: string; onFiles: boolean }`. `onFiles` is true when the file was opened from the Your files page.

`DiscoveryOpener` gains `"files"`.

| from | event | to |
|---|---|---|
| chat | tap Your files | files. The opener is "files". A held file is released first, as `openChooser` does |
| files | open a file | file, `onFiles: true`. The opener stays "files" |
| files | Add a file, choose, no agreement needed | files. The page stays open and the new row shows its reading progress |
| files | Add a file, choose, agreement needed | files with a held file: the existing `HeldFilePanel` shows, titled and closed like today's chooser |
| files, held | Add this file | files |
| files, held | Choose another file | files |
| file, `onFiles` | Close, Back, or Remove | files |
| file, not `onFiles` | Close, Back, or Remove | chat, as today |
| files, or files held | Back to chat, Close, phone Back, Escape | chat. Focus returns to the Your files button |

After Close on a file opened from the page, focus returns to that file's button on the page.

Phone Back must close the file first, then the page. `useBackCloses` keeps one history entry while its flag is true. Use a second `useBackCloses` call for `file` with `onFiles`, so each level has its own entry. Prove it with a real Back press twice.

## Screen
- `ProgressStrip` (phone only): button "Your files", `data-testid="open-files"`, between Your brief and Review. All four buttons keep `min-h-11`. The row wraps when the words do not fit, and no word is cut. At widths 360 and 390 with normal text the four buttons fit on one row; at 320 they may wrap.
- The page is the existing `FileOverlay` dialog in a third mode, so it shares the file input, the held-file panel and the refusal notices. Order: header with Back to chat and the title "Your files"; the count line and rows that `FilesCard` shows; the limit or finished line; the warning `TEXT.sampleData` in normal dark `text-sm`; the primary button "Add a file", which opens the device's file picker directly; `TEXT.acceptedTypes`; the notice; Close at the bottom.
- Add a file is unavailable at the file limit and after the chat is finished, with the same rule and the same lines as `FilesCard`.
- Rows are shared with `FilesCard`, not copied. Element ids must not repeat, because the card at the end of the chat stays mounted behind the page.
- Not changed: the card at the end of the chat, the paper clip and its chooser, and the whole desktop screen.

## First message
The file request in `discovery-reply.ts` and in the sample data gains: "Use sample or redacted data, not real records. Your volunteer will see it." It leaves with the request when the project already has three files. AT-004.76 says the first answer choices show above the message box on a 390 by 844 phone. If the longer message pushes them below, report the numbers. Do not weaken the test and do not change the ruled sentence.

## Tests
- AT-004.83, new, on a phone: the button is in the header and is visible after the chat scrolls to its end; the page shows the files, the warning above Add a file, and no other text color than the normal one for the warning; adding a file on the page keeps the page open and shows the reading row; opening a file and closing it returns to the page; Back to chat returns to the chat with a typed draft kept; a held file (Tier 2) is asked for agreement on the page; at 200% text no button text is cut and each button is at least 44 px high; at the three-file limit Add a file is unavailable.
- AT-004.65 checks the new sentence. AT-004.79 scans the new page for small controls.
