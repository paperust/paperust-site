---
title: Features
description: What Paperust does, grouped as reading, library, network, power and clock, and system.
---

Most of the features below work in the simulator and pass their tests, but are not yet verified
on a device; the [Roadmap](/roadmap/) says which ones are. Where Paperust deliberately behaves
differently from PapyriX, whose SD card it shares, see
[Compared with other firmwares](/differences/).

## Reading

Code: [paperust-formats](https://github.com/paperust/paperust-formats), [paperust-doc](https://github.com/paperust/paperust-doc), [paperust-layout](https://github.com/paperust/paperust-layout), [paperust-hyphen](https://github.com/paperust/paperust-hyphen), [paperust-fonts](https://github.com/paperust/paperust-fonts), [paperust-builtin-fonts](https://github.com/paperust/paperust/tree/main/crates/paperust-builtin-fonts), [paperust-text](https://github.com/paperust/paperust-text), [paperust-image](https://github.com/paperust/paperust-image), [paperust-gfx](https://github.com/paperust/paperust/tree/main/crates/paperust-gfx), [paperust-app](https://github.com/paperust/paperust/tree/main/crates/paperust-app).

**Formats**

- EPUB 2 and EPUB 3 with CSS, table of contents from NAV or NCX (chosen as PapyriX chooses).
- FB2, also zipped as `.fb2.zip` or `.fbz`. The FB2 language picks the hyphenation patterns.
- HTML (`.html`, `.htm`, `.xhtml`), Markdown (`.md`, `.markdown`) and plain text (`.txt`).
- Zip archives: `.fb2.zip`, `.md.zip`, `.txt.zip`, `.html.zip` and `.fbz` open as a book when
  they hold exactly one file of that format. Any other zip opens in the library as a folder. An
  archive, an EPUB book included, may hold up to 4096 files on the X3 and X4 and up to 10,000
  on the X4 Pro.
- Text encodings: UTF-8, Windows-1251, KOI8-R and Windows-1252, detected per file. HTML
  respects `<meta charset>`.

**Layout**

- Four font sizes, justified or left-aligned text, three line spacings, four first-line
  indents, three page margins.
- Justified lines end exactly at the margin. Page breaks avoid leaving the first line of a
  paragraph alone at the bottom of a page or its last line alone at the top, and keep a heading
  with the text after it.
- Headings of the first two levels (HTML `h1` and `h2`, FB2 titles, Markdown `#` and `##`) are
  set up to two and one sizes up, limited by the largest size of the built-in reader face; never
  by scaling the letters. A family from the card has one size, so its headings stay at that
  size, bold. Superscripts are raised and subscripts lowered, and a word cut by markup
  (`note<sup>12</sup>`, bold inside a word) stays one word.
- Tables of EPUB, HTML and FB2 books are laid out as rows of cells in thin frames. Column widths
  come from the content of the cells, and text wraps and is hyphenated within its column; a word
  wider than its column is cut where the column ends. Cells can span columns and rows, and
  header cells are centred. The header row comes again at the top of every page the table goes
  on to, and never stands alone at the bottom of a page. A row moves to the next page whole
  unless it is taller than a page. A table whose columns do not fit the page becomes a list,
  each cell on a line of its own after the header of its column. A table nested in a cell
  becomes lines of that cell. A picture in a cell shows as its placeholder in EPUB and HTML and
  is left out in FB2. Right-to-left text keeps the columns in their order from the left.
  Markdown pipe tables stay text.
- Pages are cached on the SD card and laid out in the background, so a laid-out book opens at once.
  The cache commits each EPUB document (spine item) of a book as it is laid out: after a restart the
  layout goes on in the document it stopped in instead of starting again from the beginning. The
  place and the bookmarks are positions in the book's text: changing the font, the margins or the
  orientation lays the book out again and opens the page with the same first word of the page you
  were on, and a bookmark leads to its words.
- Four reading orientations. Only the book page turns; lists and menus stay in portrait.
- A light or dark theme: the dark one shows every screen but the sleep screen white on black.
- CSS: selectors of a tag or `*`, classes and an id, with one ancestor before them (`div.poem p`,
  `ol > li`), applied by specificity and order, then the `style` attribute, then `!important`;
  `text-align`, `font-style`, `font-weight`, `direction`, margins, paddings, `text-indent`,
  `break-before`, `break-after` and `page-break-*`, `white-space` (`pre`, `pre-wrap`, `pre-line`,
  `nowrap`) and `display` (`none`, `block`, `inline`), `font-size` (keywords, `em`, `%`, `rem`,
  `px`, `pt`; `small`, `sub`, `sup` and `big` too), drawn at the nearest size of the built-in
  reader face, `line-height`, and `font-variant: small-caps`. Other selectors are left out rather
  than applied too widely.

**Text**

- Hyphenation from explicit hyphens and Liang patterns for English, French, German, Russian,
  Spanish, Italian and Ukrainian. TXT and Markdown pick the language from the first 4 KiB of text.
  EPUB and FB2 books in other languages are hyphenated with
  [pattern files on the card](/guides/hyphenation/) (`/.config/paperust/hyphen/pl.hyph`):
  Polish, Dutch, Portuguese, Danish, Estonian, Lithuanian and Slovenian are shipped (the X3
  and X4 read files of up to 32 KiB, so not Dutch), and the TeX patterns of other languages
  convert to them.
- 15 built-in font faces. Font families from the card in `.epdfont` format (version 1 or 2),
  chosen separately for each font size. A family is read from the card in place, its glyphs as
  the pages need them through a glyph cache of 16 KiB (32 KiB on the X4 Pro), not loaded into
  memory whole; if the card is removed while it is in use, the book opens again with the
  built-in font. Version 2 also has advances in sixteenths of a pixel and kerning, which the
  built-in reader faces carry and the layout uses: letters evenly spaced, kerned pairs such as
  `AV` and `To` closer. A word is measured and drawn by the same shaper.
- Right-to-left and mixed text by bidi (UAX #9, without explicit embeddings): Arabic and Hebrew
  read from the right, Latin words and numbers among them from the left, brackets mirrored. A
  paragraph takes its direction from `dir` or `direction` in HTML and EPUB, else from its first
  letter. Arabic letters are joined (Persian and Urdu letters too, where the font has their
  forms; a font without them draws the letters unjoined); harakat and Hebrew points sit over
  their letters; Thai is drawn in clusters.
- Chinese, Japanese and Korean text breaks between characters with kinsoku (no line starts
  with closing punctuation or a small kana, none ends with opening punctuation, numbers stay
  whole with their `％` or `￥`), without spaces between the characters. The built-in faces have no CJK or Hebrew glyphs; a font from the card
  gives them.
- Optional text smoothing: grayscale edges in two extra panel passes.

**Images**

- Images in EPUB and FB2 books: BMP, baseline and progressive JPEG, and PNG, dithered to the
  panel's gray levels. GIF, SVG and `data:` images are skipped.
- Pictures up to 2048 × 3072 pixels on the X3 and X4 and up to 8192 × 8192 on the X4 Pro,
  each within the memory budget of its board; a larger one shows the placeholder. Progressive
  JPEG files of any size (covers over 512 KiB included).
- Book covers for the home screen and the sleep screen, from the book or from an image next to
  it.

**Navigation**

- Short Up and Down turn pages; holding them jumps to the previous or next chapter.
- Touch on the X4 Pro: left third back, right third forward, middle for the menu, swipes to turn
  pages.
- The book menu: continue reading, library, settings, "Go to" by percent (in steps of 5 %),
  statistics, bookmarks (up to 50 per book), search, the notes and the links of the page and
  the chapters.
- Notes: EPUB `noteref` links (and links of raised note numbers or `*`, `†`), FB2 links of
  `type="note"` and Markdown `[^1]` open the note in a sheet over the lower part of the page,
  laid out in the reader's font and paged when long (up to eight pages, `8/8+` when the note
  goes on). On the X4 Pro a tap on the reference (or on its line beside it) opens it; on every
  board "Notes on this page" in the book menu does. Back closes it on the same page. EPUB
  footnotes and Markdown definitions are left out of the reading flow; EPUB end notes stay in
  it and open in the sheet too; notes are not placed at the bottom of the page.
- Links: EPUB and HTML links to an id or another document, FB2 links that are not notes and
  Markdown links to a heading are underlined and followed to their target: on the X4 Pro by a
  tap, on every board from "Links on this page" in the book menu. Back on the X4 Pro, or
  "Return" in the book menu, goes back to the page of the link (up to four steps, forgotten
  when the book closes, at a restart or sleep and with new reading settings). Looking for a
  target in a book of one file shows a message, and a key stops it. A link out of the book (a web address, an e-mail) is underlined with
  dots and shows its address instead of opening; a link to nothing says so.
- Search in the book: "Search in the book" in the book menu takes a query on a keyboard of Latin
  and Cyrillic letters and digits, or one of the last five queries. It finds the query anywhere
  in the text in reading order, without regard to case or diacritics (`ёлка` finds `Ёлка` and
  `елка`, `cafe` finds `CAFÉ`, `strasse` finds `Straße`), across lines, pages and hyphenation,
  through soft hyphens and ligatures; note bodies are not searched. A message shows how far it
  got and how many matches it found, and a key stops it. The results list each match with the
  text around it and its page; up to 100 are kept at once on the X3 and X4 and 500 on the X4 Pro
  (fewer when the text around them is long), and "Next matches" goes on. A match opens on its page with the matched letters underlined by a
  thick bar until the page turns; "Next match", "Previous match" and "Return" (back to where the
  search left) are in the book menu.
- Reading statistics per book: progress, time read, sessions and pages turned.

![A book page with justified, hyphenated text](/screens/reader.png)
![A picture on an EPUB page, dithered to the panel](/screens/reader-images.png)
![The book menu with the table of contents](/screens/book-menu.png)

## Library

Code: [paperust-app](https://github.com/paperust/paperust/tree/main/crates/paperust-app), [paperust-ui](https://github.com/paperust/paperust/tree/main/crates/paperust-ui).

- **Home screen** with the battery level and the last book: its cover, title and author.
  Buttons: Read, Library, Apps, Settings.
- **Library** rooted at a books folder, `/books` by default. Without that folder the library is
  the whole card. Folders nest freely, hidden files and unknown formats are not shown.
- **Recent** books: up to 20, newest first, with the page where each was left. Books that are
  gone from the card drop out of the list.
- **Resume**: after sleep or a power loss the device opens the same book on the same page.
- **Apps**: the 2048 game, File transfer, Calibre Sync, LocalSend, Printer and Book catalogs.
- **Languages**: English and Russian interface.
- **On-screen keyboard** for network names and passwords.

## Network

Code: [paperust-net](https://github.com/paperust/paperust-net), [paperust-web](https://github.com/paperust/paperust/tree/main/crates/paperust-web), [paperust-app](https://github.com/paperust/paperust/tree/main/crates/paperust-app).

Most of it has run on an X4 Pro; Calibre has not, and nothing has run on an X3 or X4. The
[Roadmap](/roadmap/#network) lists each part.

- **Wi-Fi**: up to eight saved networks tried in order, a scan to join a new one, or a WPA2
  hotspot named `Paperust` with the password on the screen. See [Wi-Fi and file transfer](/guides/wifi-file-transfer/).
- **Web server** at `http://<ip>/` (or `http://paperust.local/`) with the web UI of
  PapyriX: browse, upload, download, rename, delete, create folders, add reader fonts, upload
  signed firmware. The screen shows a QR code for the address and an access code the page asks
  for.
- **Calibre wireless device**: receives and deletes books, with an optional password. See
  [Calibre](/guides/calibre/).
- **LocalSend** receiver, over HTTPS on the X4 Pro and over plain HTTP on the X3 and
  X4; files go to `/received`. See
  [LocalSend](/guides/localsend/).
- **Printer**: a driverless IPP printer, found by computers and phones over mDNS. Each page is
  shown on the screen and kept in `/printouts`. See [Printing](/guides/printing/).
- **Book catalogs** (OPDS): browse and search a catalog, for example the one of your Calibre
  server or Project Gutenberg, and download books to the books folder. Catalogs over HTTPS open
  on the X4 Pro only. See [Book catalogs](/guides/catalogs/).
- **mDNS**: while the web server or the printer runs (on a network or the hotspot), one responder
  announces the reader as `paperust.local` and them as services (`_http._tcp`, `_ipp._tcp`), with
  the probing and conflict handling of RFC 6762: if another device holds the name, the reader
  takes `paperust-2.local`.
- **Time sync** over NTP from the settings. See [Clock and time sync](/guides/clock/).
- **One network service at a time.** On the X3 and X4 the open book is closed while Wi-Fi is on,
  so that the book and the radio never share the memory, and reopens at your place when Wi-Fi
  goes off; the X4 Pro keeps it open.

## Power and clock

Code: [paperust-app](https://github.com/paperust/paperust/tree/main/crates/paperust-app), [paperust-platform](https://github.com/paperust/paperust/tree/main/crates/paperust-platform), [paperust-drivers](https://github.com/paperust/paperust-drivers), [paperust-ui](https://github.com/paperust/paperust/tree/main/crates/paperust-ui), [paperust](https://github.com/paperust/paperust).

- **Sleep screen**: the cover of the current book, a text screen, or your own picture
  uploaded from the web file manager's Sleep tab.
- **Clock while on external power**: holding Power while charging shows the clock instead of
  sleeping and moves it on every minute.
- **Deep-sleep clock on battery** (setting "Clock on battery: Power saving"): the device sleeps
  and wakes once a minute to draw the time.
- **Time zones** of the IANA database with their daylight saving time, chosen by region and city.
  See [Clock and time sync](/guides/clock/#time-zone).
- **Auto-sleep** after 5, 10, 15 or 30 minutes without input, or never. See
  [Auto-sleep](/guides/auto-sleep/).
- **Front light** on the X4 Pro: brightness, warmth, a light timer and smooth fades. See
  [Front light](/guides/front-light/).
- **Battery** level from the CW2017 gauge on the X4 Pro, the BQ27220 on the X3 and the ADC on
  the X4.

![The sleep screen with the cover of the current book](/screens/sleep-cover.png)
![The clock while on external power](/screens/clock.png)

## System

Code: [paperust](https://github.com/paperust/paperust), [paperust-platform](https://github.com/paperust/paperust/tree/main/crates/paperust-platform), [paperust-app](https://github.com/paperust/paperust/tree/main/crates/paperust-app).

- **Firmware update** from `/firmware.bin` in the settings, uploaded over the web UI or copied
  to the card, or from `/force_update.bin` at startup. The image is checked before anything is
  written, Paperust images must carry an Ed25519 signature by a key the firmware trusts, and a
  new image must confirm itself or the device returns to the previous one. Going back to PapyriX
  from the card stays possible. See [Installing](/guides/installing/).
- **[Web installer](/install/)**: the first installation from Chrome or Edge over a USB cable, a
  backup of the flash and the choice of the slot that starts.
- **Update over Wi-Fi** at the press of a button: a signed list of the latest release, then its
  image, over HTTPS on the X4 Pro and from a mirror over HTTP on the X3 and X4.
- **Settings** in five groups, with lists of values, a sample paragraph for the layout and a
  stepper for the front light. See the [settings reference](/guides/settings/).
- **Settings and Wi-Fi import** from PapyriX, once, on the first start: font size, line
  spacing, alignment, hyphenation, text smoothing, orientation, auto-sleep, the front light timer
  and smoothing, the sleep screen and the saved Wi-Fi networks; then one question whether to
  erase the PapyriX files read. See [Switching from PapyriX](/guides/migrating/).
- **Coexistence**: Paperust keeps the PapyriX partition table and writes its board tag, so it
  installs into the spare slot and each firmware's updater accepts the other's images; Paperust's
  own updater checks the board in its own image descriptor.
- **PC simulator** that runs the same application as the firmware, headless with a script or in
  a window. See [Simulator](/developers/simulator/).
- **Remote image**, a separate build (`paperust-<board>-remote.bin`, version `+remote`): an API
  and a page on port 8080 that mirror the reader to a browser and take its buttons from there or
  from a test script (remote mode, X4 Pro), or show pictures sent to the device (display mode,
  every board). The normal images contain none of it. Not yet checked on a device. See
  [Remote image](/guides/remote/).
