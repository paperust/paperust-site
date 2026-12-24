---
title: Compared with other firmwares
description: Where Paperust behaves differently from PapyriX, the firmware whose SD card, partition layout and data it shares.
---

Paperust shares the SD card and the partition layout with
[PapyriX](https://github.com/bigbag/papyrix-reader), and its page layout is checked against snapshots
first made from PapyriX code, so this page compares it with PapyriX (version 1.38.2) in detail.
Paperust keeps no compatibility with PapyriX: where its behaviour was a quirk, it is fixed. The differences
below are deliberate; each is recorded with its reason in the project plan (`docs/PLAN.md` in the
firmware repository). [CrossPoint](https://github.com/crosspoint-reader/crosspoint-reader) and
[CrossInk](https://github.com/uxjulia/CrossInk) keep their own data formats and are not compared
here; see [Related projects](/related/).

## Boards and scope

- **Boards.** Only the X4 Pro (ESP32-S3) and the X3 / X4 (ESP32-C3, one image) are supported. The
  X4 v2 Classic, the Seeed reTerminal Sticky and the Murphy M4 are not, together with their
  drivers, their install packages and their per-board checks.
- **Apps.** Only 2048. Lights Out, Sokoban and Go are deferred. There is no interactive Clock
  app and no other clock face.
- **Formats.** XTC is not supported yet. Knuth–Plass line breaking is not implemented: PapyriX
  has it, but no parser calls it.
- **Sleep screens.** Of the five PapyriX modes the cover and the custom picture are
  implemented; the others are replaced by a text screen. Instead of a folder of BMP files
  (`/sleep`, not used) there is one custom picture in JPEG, PNG or BMP, uploaded on the web file
  manager's Sleep tab.
- **Themes.** No `.theme` files: a Light or Dark setting inverts the screens.

## Data on the card

- **Own data folder.** Paperust keeps everything in `/.config/paperust/`, so both firmwares can
  use one card; it writes to `/.papyrix/` only to erase the imported files if you agree. Data of older Paperust builds in
  `/.paperust/` is moved there at startup.
- **Own formats.** Settings, recent books, statistics, bookmarks and positions are versioned
  text files, written to a temporary file and renamed into place. Paperust keeps no compatibility
  with PapyriX data: on the first start it [imports the PapyriX settings and Wi-Fi
  networks](/guides/migrating/) once, and nothing else.
- **Recent books.** Up to 20 entries in `recent.txt`; PapyriX keeps 10 with the author in
  `recent.bin`. As in PapyriX, books deleted over the web server leave the list; Paperust also
  forgets the last opened book if it was deleted.
- **Reading statistics.** A text file of up to 64 books, with an extra counter of pages turned.
- **Bookmarks.** A text file per book. A bookmark remembers the position in the book's text of
  the first word of its page, with the first words as its label, so it leads to the same words
  after the layout changes. So does the reading place. Places and bookmarks that older Paperust
  builds saved as page numbers are converted once: the place when the book is next opened, the
  bookmarks when its menu is next opened.
- **Wi-Fi passwords.** `wifi.txt` with base64-encoded names and passwords. Base64 only hides
  them from a casual look, like the XOR of PapyriX; it is not encryption. PapyriX networks are
  not taken over.
- **Books folder.** The library starts at `/books` (a setting); without that folder it is the
  whole card. Calibre writes books there, not to `/Calibre`.
- **Fonts from the card.** Families live in `/.config/paperust/fonts/<name>/`. A font file is
  read into memory whole, up to 4 MiB; there is no streaming glyph cache.

## Book formats and layout

- **FB2** is read as one stream with continuous page numbers, without splitting it into files
  per section. A file that starts in plain Latin takes its encoding from the XML declaration;
  PapyriX does not open such a book.
- **Markdown** lines are read whole (PapyriX cuts lines longer than 508 bytes and glues words at
  the cut), a line break separates words (PapyriX glues the last word of a line to the first word
  of the next), and stopping a batch mid-line does not repeat its content.
- **HTML**: a long paragraph is laid out in full lines (PapyriX cuts it at 750 words, at the
  read-buffer boundary); nesting deeper than 100 is read as text (PapyriX stops reading the
  chapter); a markup error ends the document with the text read so far.
- **CSS** goes beyond the `tag`, `.class` and `tag.class` selectors of PapyriX: ids, an ancestor
  before the selector, specificity and `!important`, and `text-indent`, page breaks,
  `white-space`, `display: block` and `inline`, `font-size`, `line-height` and small capitals,
  so the pages of an EPUB book whose style sheet uses them differ. A style sheet compiles once per book, at most 512 selectors.
- **EPUB**: an `href` is also looked up with `%XX` decoded and `.` segments dropped; of several
  `dc:title` the first one wins (PapyriX joins them).
- **Notes.** A reference to a note (EPUB `noteref` or a raised note number, FB2 `type="note"`,
  Markdown `[^1]`) opens the note in a sheet over the page: a tap on the X4 Pro, "Notes on this
  page" in the book menu on every board. EPUB footnotes and Markdown definitions are left out
  of the reading flow (EPUB end notes stay in it), and an FB2 reference joins the
  word before it. PapyriX shows EPUB and Markdown notes where they stand in the text and the
  notes of an FB2 book not at all. Neither places notes at the bottom of the page.
- **Links.** Links inside the book (EPUB, HTML, FB2, Markdown) are underlined and followed: a
  tap on the X4 Pro, "Links on this page" in the book menu on every board, with "Return" (or
  Back on the X4 Pro) to the page of the link. A link out of the book shows its address. PapyriX
  shows links as plain text and does not follow them.
- **Tables.** EPUB, HTML and FB2 tables are laid out as rows of framed cells, with spans, the
  header row repeated on every page, and a list of header and value lines when the columns do
  not fit. PapyriX shows `[Table omitted]` in place of an EPUB or HTML table and has no tables
  in FB2.
- **Search.** Paperust searches the whole book without regard to case or diacritics (`ё` as `е`,
  accented Latin letters as plain ones, ligatures as their letters), across lines, pages and
  hyphenation, lists the matches with their text and page, and underlines a match on its page;
  "Next match" and "Previous match" step through them. PapyriX has no search.
- **Zip integrity.** Each entry read to the end is checked against the CRC-32 of the central
  directory; a mismatch is a read error, not garbage on the page. PapyriX does not check it.
- **XML limits.** Every XML parser keeps at most 10 000 open elements or 64 KiB of their names.
  FB2 and HTML chapters continue past the limit with a new reader, so old HTML with unclosed
  `<p>` still reads to the end. PapyriX has no limit.
- **Hyphenation language.** In PapyriX the language is a global, so a text file opened after an
  EPUB inherits its language. Paperust passes it explicitly, and TXT and Markdown detect it from
  their first 4 KiB: Cyrillic is Russian (Ukrainian if ї, і, є or ґ appear), Latin is English.
- **Hyphenation patterns from the card.** A book in a language without built-in patterns takes
  them from a [pattern file](/guides/hyphenation/) on the card (Polish, Dutch, Portuguese and
  others, converted from the TeX patterns of hyph-utf8); a changed file lays its books out again.
  PapyriX hyphenates only its built-in languages.
- **Long words.** The break point of a word wider than the line is found with a binary search
  before PapyriX's own check. The result is the same; it is faster.
- **Typesetting.** A justified line ends exactly at the right margin: the pixels left over are
  spread over its spaces (PapyriX drops them, so the right edge is ragged by a few pixels). Page
  breaks avoid leaving the first line of a paragraph alone at the bottom of a page or its last
  line alone at the top, and a heading goes to the next page with the text after it; PapyriX
  does neither. Headings of the first two levels are set up to two font sizes up; PapyriX
  draws headings at the body size. The first-line
  indent is a space before the line, on the right in right-to-left text, not spaces inside the
  first word. Words are spaced by fractional advances and kerning, which PapyriX's fonts do not
  have.
- **Right-to-left and CJK text.** Mixed right-to-left and left-to-right lines are ordered by
  bidi, and CJK text breaks by kinsoku without spaces between characters. PapyriX only flips the
  alignment of right-to-left text and treats every CJK character as a word.
- **Page margins** setting (Narrow, Normal, Wide). PapyriX has no such setting.
- **Home screen metadata.** Unknown entities such as `&mdash;` in an FB2 description are skipped
  (expat rejects the whole description); an unreadable EPUB is named after its file (PapyriX
  shows an empty card).

## Images

- **Images in FB2** are shown. PapyriX skips them.
- **JPEG 4:4:0.** PapyriX takes the lower luma block of each MCU from the wrong offset, which
  draws the bottom 8 rows of every MCU row black. Paperust fixes this.
- **PNG colours** turn gray by the full BT.601 sum, `(77 R + 150 G + 29 B) >> 8`: white is 255
  and grays stay exact. PapyriX truncated each channel on its own, up to 2 levels darker.
- **PNG** is decoded by a Rust decoder derived from pngle 1.0.2, a scanline at a time, with the
  zlib stream inflated by `miniz_oxide`, streaming, with memory independent of the image height,
  on both boards. Interlaced PNG is refused as unsupported: PapyriX draws uninitialized memory
  for it. There is no largest-free-block check before a conversion.
- **Memory budget.** Every picture is converted within one memory budget per board (120 KiB
  and 2048 × 3072 on the C3 boards, 1 MiB and 8192 × 8192 on the X4 Pro) instead of a limit per
  format. PapyriX refuses progressive JPEG files over 512 KiB, so many real covers fail silently;
  Paperust converts them on every board, since their memory does not depend on the file size.
- **Dithering.** Atkinson with the panel's contrast of 1.35, as in PapyriX, is the default.
  The converter also has Floyd-Steinberg (serpentine) and ordered dithering, a tone curve with
  gamma and averaging in linear light; the reader does not use them until they are judged on the
  panel.
- **Covers** are always 1-bit. An EPUB inside another archive is unpacked to a temporary file to
  find its cover.
- **Failed images.** There is no retry flag: a chapter that hit a temporary card error is not
  rebuilt. A picture that fails leaves a marker with its cause; one that was only over the
  memory budget is tried again on a board with a larger one, and so are covers. Pages laid out
  under the earlier rules are laid out again once, so pictures that now convert appear.
- **Home-screen thumbnail.** It is made in idle time and stops at the first button press, to be
  made at the next idle time.

## Reading screens

- **Sleep screen.** One frame: the cover is drawn without the "Sleeping" message that PapyriX
  shows first, so the first sleep with a new book waits while the cover is made.
- **Text smoothing.** The first black-and-white frame is not drawn again and a page without
  images does not decode them. There is no "sunlight fading fix" setting; the panel is always
  powered off after a refresh.
- **Russian interface.** Both string tables are built in; PapyriX builds in English and loads
  translations from the card.
- **Name.** The device calls itself `Paperust` on the home screen, the hotspot, Calibre,
  LocalSend, the printer and mDNS.

## Clock and power

- **Clock while on external power** is new. Holding Power while charging shows the clock instead
  of the sleep screen. On the X4 Pro a full battery also counts as external power, because a
  charger that finished charging gives no signal and the board has no VBUS pin: from 99 % the
  clock starts and it holds while the charge stays at 95 % or more.
- **Deep-sleep clock** ("Power saving" in PapyriX) is a setting of the sleep screen, not of a
  Clock app. A short tap on Power keeps the clock asleep; PapyriX wakes on it.
- **Time zones** are those of the IANA database with their daylight saving time, not only an offset
  from UTC.
- **No scheduled NTP sync.** PapyriX syncs every 3, 6 or 24 hours while its Clock app is open;
  Paperust syncs only when asked, from the settings, and has no NTP server list.
- **Auto-sleep** does not lower the CPU frequency when idle.
- **X3 battery.** Until the BQ27220 gauge gives a good reading, the charge is unknown; PapyriX
  shows 100 % and 4100 mV.
- **X4 battery smoothing** survives deep sleep but restarts after a software reset; in PapyriX
  it restarts only after a power-on reset.

## Network

**Web server**

- Paths that are not UTF-8 and paths with empty components (`//`) are rejected. In PapyriX a
  trailing `//` slipped past the hidden-name check.
- Requests must name the device IP in `Host` and come from its own pages (`Origin`).
- Every request but the page needs the access code shown on the screen; PapyriX has none.
- The hotspot uses WPA2 with a password kept on the card and shown on the screen; in PapyriX it
  is open.
- One connection may take 30 s plus 1 s per 4 KiB, so a slow client cannot hold the reader.
- Upload state is reset after each response.

**Wi-Fi screens**

- Moving a saved network up or down is in its actions, not on Left and Right (the X4 Pro has
  three buttons).
- No intermediate "Connected" screen with Done: the save question or the service screen follows
  directly. No Retry after a failure: pick the network again.
- Signal strength is shown as a percentage, not four bars. Power also cancels a scan or a
  connection.
- Network names that are not UTF-8 are dropped.

**Calibre**

- The password works. The C code sent it in plain text and logged it, so login with a password
  failed; Paperust sends `hex(sha1(password + challenge))`, as Calibre expects. PapyriX declares
  `/config/calibre.ini` but never reads it.
- A stable device uuid is stored on the card. PapyriX made a new one per session, so Calibre saw
  a new device every time.
- Discovery gives up after 12 s with "Calibre not found"; PapyriX waits forever.
- A timeout in the middle of a message, or 5 minutes without any message, ends the session.
- Back stops the session in any state. After books are received, Power starts over.
- An interrupted re-send keeps the previous copy of the book; in PapyriX it was truncated and
  deleted.
- `DELETE_BOOK` refuses paths with `..` and absolute paths. Calibre deletes only book files
  inside the books folder.
- There is no hotspot mode for Calibre: it is found on the network the device joined.
- There is no "Connected" screen with the IP address before the Calibre screen, and
  `DISPLAY_MESSAGE` messages are not shown (PapyriX only logged them).

**LocalSend**

- The X4 Pro receives over HTTPS too (after 0.1.1), so the sender may keep its encryption on.
- Received files are written to a temporary file and renamed into `/received` only when
  complete.
- Free space is checked: a file that would leave less than 16 MiB free is refused.
- There is no `Files` button.
- After the connection is lost, the screen waits for it to return instead of showing an error.

**Printer**

- Back on a shown page returns to the printer screen; in PapyriX it left the app.
- Every page of a job is printed (up to 64); PapyriX printed only the first.
- Free space is checked before each page.
- The 120 s connection limit is also enforced on the socket, not only between requests.
- One mDNS responder for the whole reader announces the printer, the web server and the name
  `paperust.local`, with probing, conflict renaming, goodbye packets and known-answer
  suppression. It answers only its own subnet, at most 512 bytes per reply to a legacy query,
  and limits the parsing of hostile packets (compression pointers only backwards, at most 16).
- There is no `Files` button. Entering the app does not try saved networks silently; it shows
  the same list of modes as the other network apps.

**Book catalogs**

- PapyriX has no OPDS client.

**Time sync**

- Its own SNTP client instead of the ESP-IDF one, with checks against forged replies: the origin
  timestamp must match, the stratum must be 1 to 15, and the year 2025 to 2099.

## Firmware update

- **Boot confirmation and rollback.** The running image is marked valid 30 seconds after its
  first screen (or before a sleep or an update that comes earlier, once the first screen is
  shown). A new image that crashes or restarts before that is rolled back by the bootloader.
  PapyriX does not confirm.
- **Slot switch** uses ESP-IDF's `esp_ota_set_boot_partition`, not the PapyriX `otadata` writer.
- **No cancel** during the write.
- **Board tag.** The image keeps the PapyriX tag `PAPYRIX-BOARD-V1:<board>;` only so that the
  PapyriX updater installs Paperust. Paperust's updater checks its own descriptor in
  `esp_app_desc_t` (`project_name` `paperust-<board>` and the version), and checks other
  images, such as PapyriX releases, as PapyriX does: the tag is optional, but must name this
  board when present.
- **Update over Wi-Fi.** The reader finds and downloads a newer release itself, when asked to.
- **Signed images.** A Paperust image must carry an Ed25519 signature by a key the running
  firmware trusts, on every update path; PapyriX checks integrity only. The signature sits in
  the reserved bytes of `esp_app_desc_t`, so the PapyriX updater still installs a signed image.
  An unsigned PapyriX image is taken only from the settings screen, after a confirmation on the
  device, so going back to PapyriX from the card stays possible; a web upload must be signed.
