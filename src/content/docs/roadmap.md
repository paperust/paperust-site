---
title: Roadmap
description: What Paperust can do today, what is verified on a device, and what is planned, grouped by area.
---

How to read this page:

- `[x]` **done**: implemented, tested on a PC and, where the device matters, verified on a device.
- `[x] … (not yet verified on a device)`: implemented and tested on a PC and in the
  [simulator](/developers/simulator/), but nobody has checked it on real hardware yet.
- `[ ]` **planned**: not implemented yet.

Device checks so far were made on one X4 Pro with a UC8279 panel. Nothing has run on an X3 or an
X4 yet. The source of this page is the project plan and task list (`docs/PLAN.md` and
`docs/TASKS.md` in the [firmware repository](https://github.com/paperust/paperust)).

## Devices and hardware

- [x] X4 Pro image boots from the spare slot `app1` with the existing bootloader; switching
      between `app0` and `app1` works both ways
- [x] X4 Pro panel probe and the UC8279 panel driver
- [x] X4 Pro UC8179 panel driver, the second panel variant (not yet verified on a device: no unit
      with this panel at hand)
- [x] X4 Pro buttons: Up, Down, Power
- [x] X4 Pro touch screen (GT911): taps and swipes
- [x] SD card over SDMMC with FAT and long UTF-8 file names
- [ ] exFAT cards
- [x] Deep sleep and wake on Power
- [x] Battery level on the X4 Pro (CW2017 gauge)
- [x] Front light on the X4 Pro: brightness, warmth, light timer, smooth fades (not yet verified
      on a device)
- [x] One `xteink-c3` image for the X3 and the X4: board detection, ADC buttons, shared SPI bus
      of the panel and the card (not yet verified on a device)
- [x] X3 and X4 panel drivers: UC8279 and UC8253 (X3), SSD1677 (X4), compared with the PapyriX
      drivers byte by byte on the bus (not yet verified on a device)
- [x] X3 and X4 battery, clock and external power: BQ27220 gauge with its design-capacity write and
      DS3231 clock on the X3, ADC battery on the X4 (not yet verified on a device)
- [ ] Measure the memory of the C3 boards on a device and decide on their feature set

## Book formats

- [x] FB2, also zipped (`.fb2.zip`, `.fbz`), with continuous page numbers
- [x] Plain text and Markdown, also zipped (`.txt.zip`, `.md.zip`) (verified on the X4 Pro only)
- [x] EPUB 2 and 3: container, OPF, reading order, NCX and NAV tables of contents (verified on the
      X4 Pro only)
- [x] CSS in EPUB and HTML: `tag`, `.class`, `tag.class` selectors and the main text properties
      (verified on the X4 Pro only)
- [x] HTML, XHTML and zipped HTML (HTML verified on the X4 Pro only)
- [x] Tables in EPUB, HTML and FB2 as rows of framed cells with spans and the header row on every
      page, or as a list when too wide; Markdown pipe tables stay text (verified on the X4 Pro
      only)
- [x] Zip archives with one book open as the book, other archives open as folders (verified on the
      X4 Pro only)
- [x] Encodings: UTF-8, Windows-1251, KOI8-R, Windows-1252
- [x] Zip CRC-32 check and fixed limits for every parser; a corpus of hostile books and fuzzing
- [ ] XTC and XTCH

## Layout and text

- [x] Greedy line breaking with justification, first-line indent and page cache on the card,
      laid out in the background; the cache survives a reboot
- [x] Page layout matches PapyriX page for page on the reference books
- [x] Hyphenation by Liang patterns for English, French, German, Russian, Spanish, Italian and
      Ukrainian; TXT and Markdown detect the language
- [x] Reading settings: font size, alignment, line spacing, first-line indent, hyphenation, page
      margins (verified on the X4 Pro only)
- [x] Fonts from the SD card, a family per font size (verified on the X4 Pro only)
- [x] Thai clusters and Arabic shaping; right-to-left and mixed text by bidi; CJK line breaking
      with kinsoku (verified on the X4 Pro only)
- [x] Fractional advances and kerning of the built-in reader faces (verified on the X4 Pro only)
- [x] Headings up to two sizes up, CSS font sizes, line heights, small capitals and raised
      superscripts at the sizes of the built-in reader face, words cut by markup kept whole
      (verified on the X4 Pro only)
- [x] Text smoothing with gray panel passes (verified on the X4 Pro only)
- [x] Four reading orientations (verified on the X4 Pro only)

## Images

- [x] BMP, baseline and progressive JPEG, streaming PNG, dithered to the panel (verified on the X4
      Pro only)
- [x] Images on EPUB and FB2 pages (verified on the X4 Pro only)
- [x] Book covers for the home screen and the sleep screen (verified on the X4 Pro only)

## Reading

- [x] Page turns on the buttons and by touch
- [x] The same book and page after sleep or power loss
- [x] Chapter jumps by holding Up or Down
- [x] Book menu with the table of contents
- [x] Bookmarks, up to 50 per book (verified on the X4 Pro only)
- [x] The place and the bookmarks are positions in the text, kept across changes of the font,
      the margins and the orientation
- [x] "Go to" by percent (verified on the X4 Pro only)
- [x] Notes (EPUB, FB2, Markdown) in a sheet over the page, opened by a tap on the reference on the
      X4 Pro or from the book menu; not at the bottom of the page (from the menu verified on the X4
      Pro only, the tap not yet)
- [x] Links inside the book followed by a tap on the X4 Pro or from the book menu, with a way back;
      links out of the book show their address (from the menu verified on the X4 Pro only, the tap
      not yet)
- [x] Search in the book without regard to case or diacritics, the matches listed and underlined on
      their page, next and previous (the list and a match verified on the X4 Pro only)
- [x] Reading statistics: progress, time read, sessions, pages turned (verified on the X4 Pro only)
- [x] Progress bar while a book opens or is laid out (not yet verified on a device)

## Library and interface

- [x] File browser rooted at a books folder, with folders and archives
- [x] Home screen with the cover, title and author of the last book (verified on the
      X4 Pro only)
- [x] Recent books, up to 20 (not yet verified on a device)
- [x] English and Russian interface (verified on the X4 Pro only)
- [x] On-screen keyboard (verified on the X4 Pro only)
- [x] Mini-app framework and the 2048 game (verified on the X4 Pro only)
- [ ] Lights Out, Sokoban and Go
- [ ] Interface version 2: one screen structure for every board, `Back` always one level up,
      every hold listed in a buttons guide (see [Interface design](/interface/); a proposal, nothing
      of it is in the code yet)
- [ ] Separate first-repeat delay for held buttons (0.4 s to hold, 0.6 s to the first repeat)
- [ ] Long touch on the X4 Pro for context actions

## Power, sleep and clock

- [x] Sleep screen with the book cover, or a text screen (not yet verified on a device)
- [x] Sleep screen with a custom picture from the web file manager (not yet verified on a device)
- [x] Clock instead of sleep while on external power (verified on the X4 Pro only)
- [x] Deep-sleep clock on battery that wakes once a minute (not yet verified on a device)
- [x] IANA time zones with daylight saving time (not yet verified on a device)
- [x] Auto-sleep after 5, 10, 15 or 30 minutes without input (5 minutes verified on the X4 Pro
      only)
- [ ] Clock app with other clock faces

## Network

- [x] Wi-Fi: saved networks, scan and join, WPA2 hotspot (not yet verified on a device)
- [x] Web server for file transfer with a QR code on the screen (verified on the X4 Pro only)
- [x] Calibre wireless device with a working password (not yet verified on a device)
- [x] LocalSend receiver (verified on the X4 Pro only)
- [x] Driverless IPP printer with an mDNS announcement (verified on the X4 Pro only)
- [x] Book catalogs (OPDS) with search and downloads, over HTTPS on the X4 Pro only (verified on
  the X4 Pro only)
- [x] LocalSend over HTTPS on the X4 Pro (verified with `curl`, not yet with the LocalSend app)
- [x] Time sync over NTP (verified on the X4 Pro only)
- [x] Password for the hotspot and an access code for the web server shown on the screen (not yet
  verified on a device)
- [x] One mDNS responder: `paperust.local`, the web server and the printer, with probing and
  conflict renaming (not yet verified on a device)

## Firmware update and data

- [x] Update from the settings (`/firmware.bin`, also uploaded over the web UI) and from
      `/force_update.bin` at start: image check (size, chip, segments, checksum, SHA-256, board
      by Paperust's descriptor or the PapyriX tag), boot confirmation and rollback (the
      update from the settings and the confirmation verified on the X4 Pro only)
- [x] Ed25519-signed images on every update path, a web upload checked before it is kept, the
      way back to PapyriX from the card kept (not yet verified on a device)
- [x] Own data folder `/.config/paperust/`, so one SD card serves Paperust and PapyriX (not yet
      verified on a device)
- [x] One-time import of the PapyriX settings on the first start (verified on the X4 Pro only)
- [x] Update over Wi-Fi at the press of a button: a signed manifest, HTTPS to GitHub on the X4 Pro
      (verified on the X4 Pro only), a mirror over HTTP for the X3 and X4 (not yet verified on a device)
- [x] Releases on GitHub, and their mirror
- [x] [Web installer](/install/): installation, backup and choice of the slot from the browser
      (verified on the X4 Pro only)
- [x] Return to the previous slot when a new image does not confirm itself (verified on the X4 Pro
      only)

## Development

- [x] PC simulator: headless with a script, or in a window with mouse touch
- [x] Output compared with PapyriX code: pages, panel bus traces, images, UI scenes, hyphenation,
      text helpers, PapyriX settings files
- [x] Fuzzing of every parser; heap measurements under valgrind
- [x] The general-purpose libraries in repositories of their own, all public (see
      [Architecture](/developers/architecture/#repositories))

## Not planned

These are deliberate choices, explained in [Compared with other firmwares](/differences/):

- the X4 v2 Classic, the Seeed reTerminal Sticky and the Murphy M4 boards;
- Knuth–Plass line breaking;
- compatibility with PapyriX data beyond a one-time import of its settings;
- scheduled NTP sync in the background.
