---
title: Architecture
description: The repositories of Paperust, and how the same application runs on the device and in the simulator.
---

## Principles

- **Rust `std` on ESP-IDF.** The firmware uses `esp-idf-svc` and `esp-idf-hal` (ESP-IDF 5.5), so
  the same `std::fs`, `std::net` and `std::thread` code runs on the PC and on the device. ESP-IDF
  provides Wi-Fi, FAT on SDMMC and SPI SD cards, NVS, OTA, deep sleep and PSRAM. A `no_std` stack
  (`esp-hal` with Embassy) was rejected: FAT with long names, an HTTP server and OTA would have to
  be built from scratch, and the PC and device code would diverge.
- **One application, one loop, thin binaries.** All logic lives in platform-independent crates,
  the loop of the reader included (`paperust-runtime`). The firmware of each chip and the PC
  simulator are boards under that loop: they implement its `Host` trait.
- **No platform calls in library code.** Time, files and restarts come in as parameters or
  traits; there are no global singletons for the theme, translations, the SD card or the
  renderer, only an explicit context.
- **Drivers over `embedded-hal` 1.0.** The panel bus takes an exclusive `SpiBus` with a chip-select
  `OutputPin`, and the drivers use `OutputPin`, `InputPin` and `DelayNs`, so their command
  sequences are checked on the PC against a recording mock.
- **Boards as data, one image per chip family.** A descriptor per board
  (`paperust_platform::board::Descriptor`) holds what differs between the boards: the chip, the
  panel, touch, the front light, the real-time clock, the memory profile, the pins the firmware
  drives by number and the power policy (battery source, sign of external power, what the power
  rail holds in sleep). The code reads these values instead of asking which board it runs on, so
  a new board is a descriptor, plus a panel driver if its panel is new. The Cargo features name
  the chip family: `esp32s3` for the X4 Pro, and `esp32c3` for one image that serves the X3
  and the X4 and tells them apart at start. The X4 Pro is the only S3 board, so its image takes
  it from the descriptors when it is built; a second S3 board fails that build until the image
  chooses at start too.
- **No `unsafe`** in the library crates (`unsafe_code = "forbid"`). In the firmware it is
  confined to one module, `esp_sys_ext`: safe wrappers of the ESP-IDF calls, each with the
  invariant that makes it safe in a `SAFETY` comment. The crate roots deny `unsafe_code` and
  allow it for that module only.
- **Fixed limits.** Every buffer that depends on input has a documented limit; there is no
  `unwrap` or unchecked index on file data.

## Repositories

Paperust lives under [github.com/paperust](https://github.com/paperust). The crates that are of use
only inside Paperust (the application, its runtime loop, the UI, the renderer, the hardware
traits, the board and platform logic, the built-in fonts and the web file manager) are in
the `paperust` repository, under `crates/`. The general-purpose libraries that any Rust program
could use have repositories of their own, so that each builds, tests and fuzzes on its own:

| Repository | Contents |
| --- | --- |
| [paperust](https://github.com/paperust/paperust) | The product: the application, runtime loop, UI, renderer, hardware traits, platform, built-in font, web file manager and remote crates, the ESP-IDF firmware, the PC simulator, the heap, OTA boot-slot, firmware signing, web server and remote API tools, and the design notes |
| [paperust-formats](https://github.com/paperust/paperust-formats) | Book formats: EPUB 2/3 with CSS, FB2, HTML, Markdown, plain text with its encodings, ZIP, pictures, covers and metadata |
| [paperust-doc](https://github.com/paperust/paperust-doc) | A resumable stream of document events between book parsers and page layout |
| [paperust-layout](https://github.com/paperust/paperust-layout) | Line breaking, justification, pagination of document events, and the `ContentParser` trait |
| [paperust-hyphen](https://github.com/paperust/paperust-hyphen) | Hyphenation at explicit hyphens and by Liang patterns, built in for seven languages and from pattern files for others |
| [paperust-fonts](https://github.com/paperust/paperust-fonts) | The `.epdfont` font format, font families and a shaper |
| [paperust-text](https://github.com/paperust/paperust-text) | UTF-8 decoding of untrusted text, NFC composition, Thai and Arabic shaping, bidi and line breaking, search without case or diacritics, and language detection for hyphenation |
| [paperust-epd](https://github.com/paperust/paperust-epd) | E-paper panel bus, panel probe and drivers: UC8279 and UC8179 (X4 Pro), UC8279 and UC8253 (X3), SSD1677 (X4) |
| [paperust-drivers](https://github.com/paperust/paperust-drivers) | Drivers for the I2C chips of Xteink readers: GT911 touch, BQ27220 and CW2017 fuel gauges, BM8563 and DS3231 real-time clocks |
| [paperust-image](https://github.com/paperust/paperust-image) | BMP, baseline and progressive JPEG and PNG decoding, with dithering and scaling row by row |
| [paperust-net](https://github.com/paperust/paperust-net) | Network services: HTTP server core, Calibre wireless device, LocalSend receiver, IPP printer, OPDS catalogs, mDNS and SNTP |
| [paperust-site](https://github.com/paperust/paperust-site) | The documentation site, built with Astro and Starlight |

The descriptions above are the first lines of the repositories' READMEs; `just check-sync` in
this site's repository checks that they agree.

Every library is one crate at the root of its repository, with its own tests and CI; most also
carry test data, committed snapshots, generators and fuzz targets
(see [Verification](/developers/verification/)). The libraries depend on each other by git: `text`
is used by `fonts` and `hyphen`, these and `doc` by `layout`; `doc` and `text` by `formats`;
`epd` by
`hal`; `drivers` by `platform`; `platform`, `fonts`, `image` and `text` by `gfx`; `gfx`,
`platform`, `fonts` and `image` by `ui`; `ui`, `gfx`, `formats`, `doc`, `layout`, `fonts`, `image`,
`hal` and `platform` by `app`, which pairs the events of `formats` with the paginator of
`layout`; `app`, `epd`, `gfx`, `hal` and `platform` by `runtime`; `net` uses `text` and `image` (the
printer's BMP header); `web` uses `net` and `formats` (`FileKind`, to tell which uploaded files are
books). `doc`, `epd`, `drivers`, `image` and `text` depend
on no other repository. The firmware uses `runtime`, `app`, `drivers`, `epd`, `fonts`, `gfx`, `hal`,
`net` and `platform`; the simulator uses `runtime`, and `epd` and `hal` for the frames and the
refresh mode it shows.

The libraries are regular Cargo dependencies; see
[Building](/developers/building/#library-repositories) for working on several of them together.

## The firmware repository

```text
crates/paperust-app            the application: screens, reader, library, settings, apps, network screens (fuzz/: fuzz targets)
crates/paperust-runtime        the loop of the reader over the Host trait, for both chips and the simulator
crates/paperust-ui             UI elements and widgets (the list, the dialog, the status line), the theme, the keyboard, the home and clock views, QR codes
crates/paperust-gfx            the renderer on the 1-bit frame buffer, in four orientations (fuzz/: fuzz targets)
crates/paperust-hal            hardware traits: Clock, Storage (the card), and RefreshMode of paperust-epd
crates/paperust-platform       boards as data (pins, panel, power policy, memory profile), input, touch, battery, clock time, front light, firmware image check (fuzz/: fuzz target)
crates/paperust-builtin-fonts  the fonts built into the firmware
crates/paperust-web            the web file manager: the routes of the web server and its page (fuzz/: fuzz target)
crates/paperust-identity       the certificate a device shows to LocalSend senders
crates/paperust-update         the firmware update over Wi-Fi: the signed list of a release and the download
crates/paperust-remote         the remote image and the test image: the board wrapped for a browser or a test, the mirror of the frames (fuzz/: fuzz targets)
firmware/paperust-fw           ESP-IDF firmware: the boards under the runtime (separate Cargo workspace, built in Docker)
bins/paperust-sim              PC simulator: a simulated board under the runtime
tools/golden                   the golden trace: every screen of 1065 simulator scripts against a commit of main
tools/heap                     heap measurements under valgrind
tools/otadata.py               builds and decodes the OTA boot-slot selector
tools/tz                       generates the time zone table from a pinned tzdata release
tools/web                      HTTP limit and load checks of the web server on a reader
tools/remote                   a Python client of the remote API and an example test
tools/cable                    a Python client of the test image over USB and the device check
tools/siblings                 the shared Cargo [patch] and [env] configuration for side-by-side checkouts
docs/                          plan, task list, navigation, firmware update notes, interface design
```

## The application

`paperust-app::Shell` keeps the screens on a stack: home, library, book, book menu, settings, the
apps and the network screens. Each screen is a module of its own and implements one trait,
`Screen`: it gets an event (a button, Back, a tap, a swipe, news from the radio) with the context
the screens share, draws itself and returns a transition (stay, redraw, open a screen over it, go
back, open a book, show an error, start long work, sleep), which the shell carries out. The open
book lives in that context, outside the stack, so the menus over it never move it and it is laid
out once; opening books, long work, sleep and the clock stay in the shell. Each `Step` (an input event with the current time, the clock tick,
the auto-sleep, news from the radio, long work going on) goes in through `Shell::step`, and the
`Effect`s it returns come out in order: a request to the radio, the frame to show (a refresh of a
given kind, full, half, fast or gray, or sleep) and a firmware update. The shell never touches
the hardware directly; it reaches the card through the `Storage` trait of `paperust-hal` it is
given: `std::fs` on the device and in the simulator, a card in memory in the tests.

- **Input.** Buttons are polled by a thread every 10 ms and queued, so presses are not lost while
  the main loop draws or lays out pages. `ButtonTracker` turns them into press, long press,
  repeat and release; GT911 touch frames become taps and swipes. The same code runs in the
  simulator.
- **UI.** Free functions draw plain view structures, and widgets keep the little state they
  need: the list keeps its selection, its scroll and one row buffer, and asks a `RowSource` for
  the rows on the screen only, so a key press in a long list makes no text for the rows out of
  sight; the dialog gives the answer under a tap; the status line of a book keeps its text. Hit
  tests use the same geometry as drawing. The theme (`ink`, `paper` and the metrics) is in the
  context of the screens; the app always draws black on white, and the platform inverts the
  frame for the dark theme.
- **Long work** (opening a book, applying settings, laying out a book to its end) runs in steps
  through `Step::Settle`, which returns a progress frame now and then, until it returns nothing.
- **Layout in idle time.** An open book is laid out to its end while there is no input. On the
  X4 Pro a thread on the second core does it: it gets the parser with a batch of two pages to
  make and gives both back, and the reader on the main loop writes the pages to the card, so
  nothing is shared and a press does not wait for the layout. A turn past the pages laid out
  waits for the batch that is out, then goes on by itself. Sleep, new settings and closing the
  book stop the batch first. The X3 and X4 have one core and lay out in the main loop, two
  pages at a time; their image does not hold the thread.
- **Network.** The shell asks for the radio through `NetRequest` (connect, scan, start a hotspot,
  stop) and hears back through `NetEvent`. The board owns the radio. The web server, Calibre,
  LocalSend, the printer and SNTP run in worker threads with a stop flag and a bounded event
  queue, the same on the device and in the simulator, so the interface never waits for a
  client. The web server, LocalSend, the printer and the Calibre session share one HTTP/1.1
  layer, `http_core` of paperust-net: one head parser, one body decoder (identity and chunked)
  and one buffered connection with a deadline budget, with the same head limits everywhere.
  The service threads run at the main loop's priority, not above it. While a thread writes the
  card, FatFs refuses to write, delete or rename a file another thread has open
  (`CONFIG_FATFS_FS_LOCK`), and the web server leaves the open book alone.

## The loop

`paperust-runtime` runs the shell on a `Host`, the board: the X4 Pro and the C3 firmware each
implement it, and so does the simulator. The firmware calls `Runtime::run`, which never returns;
each pass of it:

1. the board's own work: the confirmation of a new image, the memory log;
2. the radio: every request of the shell, then at most eight pieces of news, whose screens are
   shown once with the strongest refresh any of them asked for, then the web server's news
   (the books deleted through it; the server itself answers on its own thread), then the
   installation of an image that came over Wi-Fi;
3. the battery, the time of day and external power, and the clock tick while the clock shows;
4. every input event that waits: its request to the radio first (so the radio goes off before
   the sleep screen), the radio's frame, the event's own frame, the long work it announced with
   its progress, then a firmware update the settings asked for;
5. the auto-sleep, then a rest of one button sample when there was no input and no layout to do
   in idle time.

Before every frame but the sleep screen the front light gets the shell's level; once the shell
falls asleep that level is off, so the light goes off (or starts its fade) before the sleep
screen is drawn. A page with smoothed text goes to a panel with grayscale waveforms as
`FrameRef::Gray4`, to any other as a black-and-white frame. With the dark theme the runtime
inverts the frame on its way to the panel and back after it, so the shell keeps drawing black on
white; such a page then goes black and white, and the sleep screen is never inverted. After the
sleep screen the board
sleeps: the light is made sure to be off, the panel and the card go down, and with the clock asleep on battery a timer wakes it at the next minute,
only when the sleep screen was shown. What only a board knows stays behind `Host` methods: the
panel's bus, the sleep sequence, the C3 radio driver started on demand and dropped when unused,
the OTA write, and the update at start from `force_update.bin`. The simulator, driven by a
script, calls the parts of a pass itself, and its radio answers at once; the runtime's tests run
the loop on a scripted host.

`Host` has a supertrait `Screen` for the panel and the front light (`grayscale`, `show`,
`light`): the progress of a firmware update draws on it, and a wrapper can stand in front of the
board's panel. That is how the remote image works (`paperust-remote`, `docs/REMOTE.md` in the
firmware repository): `Remote<H: Host>` is a `Host` around the board's one that copies every
frame for clients, gives the shell input from the network after the board's own, keeps the
device awake (`Host::keeps_awake`) and the network link up, and serves its HTTP API from the
loop's own thread. Its display mode runs no shell at all: `Display<H: Host>`, a small loop that
shows the frames a client sends. The simulator runs both (`--remote`), and so do the firmware's
remote images (the feature `remote`, `just fw-remote`; the X3 and X4 image display mode only),
which add the board, the network held from the start and an mDNS name.

The test image wraps the board the same way: `Cable<H: Host>` in the same crate takes its requests
from the USB port and passes the radio and the sleep through to the board (the feature `cable`,
`just fw-cable`; the simulator's `--cable`).

## The reading pipeline

1. **Format parser**: a streaming parser per format in `paperust-formats`, resumable after any
   event; `paperust-app` pairs it with the paginator as a `ContentParser`, resumable in batches,
   which must give the same pages whatever the batch size. The tests lay out every input in batches
   of 1 and 3 pages, in the reader's schedule (5 pages, then 50 from the 30th page on) and all
   at once; HTML and EPUB, whose inputs are larger, in the reader's schedule and all at once.
   The parser of every format only emits the document events of `paperust-doc` (blocks with
   their insets, runs of words, line ends, titles, empty lines, pictures, anchors, chapters, page
   breaks, references to notes and note bodies, links and their targets, tables, rows and cells, each with its file of the book and its byte
   offset in it), which the one `Paginator`
   of `paperust-layout` lays out, with an option where a format's rules differ (`docs/DOC_IR.md`
   of the `paperust` repository). A parser hands the pictures it finds to an `ImageSink` of the
   app, which converts them for the page with `paperust-image`; the `Paginator` places them. The
   chapters of an EPUB book come from its table of contents, on the pages the `Paginator` binds
   to their anchors. The style sheets of an EPUB book compile once into selectors matched by
   hashes against the open elements, and CSS reaches the `Paginator` only as block properties
   (alignment, insets, the first-line indent, a page break before the block, the font size and
   line height) and run styles (bold, italic, size, small capitals, raised or lowered, glued to
   the word before when markup cuts a word); each part is a switch of
   `CssRules`, so tests compare it with the pages of the parser version before it
   (`PARSER_VERSION` 6, whose tables are `CssRules::tables`: a table, its rows and its cells
   with their spans and headers, a paragraph of a cell a line break; version 5 brought the links,
   `CssRules::links`: the words of a link between `LinkStart` and `LinkEnd`, a target where an id
   stands; version 4 brought the notes,
   `CssRules::notes`: references marked on their words, footnote bodies left out of the flow,
   and every note read alone by `EventSource::select_note` for the popup of a note). `paperust-formats` needs no fonts and no layout: it depends only on
   `paperust-doc` and `paperust-text`.
2. **Layout**: greedy line filling with hyphenation, justification that spreads the leftover
   pixels, a first-line indent before the first word, bidi (the words of a paragraph resolved
   into levels by UAX #9 of `paperust-text`, each line reordered) and CJK line breaks with
   kinsoku (UAX #14), in windows of 512 words; the `Paginator` keeps widows and orphans off page
   edges and headings with the block after them. Headings, CSS sizes and small capitals are set
   at the nearest size of the font (the four sizes of the built-in reader face, one for a family
   from the card), each word stored with its size step and baseline; a glued run is joined to the
   word before it, with no space and no line break between them. Words are measured with the `Shaper` of
   `paperust-fonts` (fractional advances, kerning, joined Arabic, right-to-left runs) that the
   renderer draws them with, so the two cannot drift. A table is laid out as rows of cells, its
   columns from the narrowest and widest widths of their cells, or as a list of header and value
   lines when they do not fit, within bounds of 64 columns, 256 cells and 512 words kept at a
   time. Each typesetting rule is a switch of `Typesetting`, so tests compare a rule with the
   pages of the layout version before it (`LAYOUT_VERSION` 6, whose tables are
   `Typesetting::tables`).
3. **Page store** on the SD card: `/.config/paperust/cache/<hash>/pages.bin`, one append-only file
   of parts (the pages of one file of the source: one part for a plain book, one per EPUB document,
   a spine item), with the chapter list in `sections.txt` and the place in `position.txt`. The file
   has a header (magic, format 8, book format, layout and parser versions, a key of the settings and
   the font, a fingerprint of the book file) with two commit slots, each in a sector of its own,
   then records: a record per page, the words as spans and one arena of their texts (then the
   references to notes of its words, its links and the boxes of the cells of its tables, if
   any), read with one
   allocation and drawn from its bytes, with a hash so that a damaged record is an error; and, when
   a part is laid out to its end, a part end with an index of its records and page starts and the
   anchors the table of contents points at. Pages are synced after every batch; a part end is synced
   and then committed in the slot not in use, so a power loss keeps the last commit, and the tail
   after it is checked and cut off on open; the last commit also says whether the book is laid out
   to its end. Nothing is renamed. Only the current page is in memory. After a restart, the layout
   of an EPUB book goes on at the document after the last part committed (`EventSource::seek_part`
   of `paperust-doc`); other books start again from the beginning and skip the pages stored. Each
   page record starts with the position in the source of the page's first word (`SourcePos`: the
   file of the book and the byte offset in it); the place and the bookmarks (`bookmarks.txt`) keep
   that position, which does not depend on the settings, and the chapters their pages. After the
   font, the margins or the orientation change, the book is laid out until the page that holds the
   saved position, found by binary search over the starts of the pages. Pages stay valid while the
   book file (size and modification time) and the layout fingerprint are unchanged; the background
   layout continues while there is no input. Partial pages of a Markdown, FB2, HTML or EPUB book are
   continued only if the document events made them (`cache.txt` notes it): those of the parsers
   before the events depended on where their batches ended, and could not be continued seamlessly,
   so such a book is laid out again.
4. **Renderer** (`paperust-gfx`): a 1-bit frame buffer in four orientations, text, images and
   gray planes for smoothed text. Each frame is drawn on a canvas in its own orientation and
   mode, which notes the rectangles of the panel it writes; the application keeps the
   orientation of the frame on the panel and maps touch points with it.
5. **Panel driver** (`paperust-epd`). The probe identifies the controller and `AnyPanel` holds its
   driver. `Panel::show` takes a frame (`FrameRef::Mono`, or `FrameRef::Gray4` for smoothed
   text, whose gray planes the application draws into the one frame buffer when the panel asks for
   each) and a `RefreshMode`, and returns a `PanelError` when the panel did not answer. The refresh
   mode is the one type of the application, the simulator and the drivers (`paperust-hal`
   re-exports it).

The cache folder of a book is named by a stable FNV-1a 64-bit hash of its path, computed by the
firmware itself.

## Memory

- One code base for every board, with a memory profile given by the board
  (`paperust_platform::Board::profile`): `Lite` on the X3 and the X4 (ESP32-C3, about 380 KB of
  heap, no PSRAM), `Full` on the X4 Pro and the PC; the simulator runs `Lite` with `--board x3`
  or `--board x4` (except its remote mode, which only the X4 Pro runs). The features are the
  same; the profile's `Limits` hold what differs: the free block the custom sleep image waits
  for on the C3 (112 KiB), the requests the remote API lets wait (2 on the C3, 4 on the X4
  Pro), the entries an archive may have (4096 on the C3, 10,000 on the X4 Pro and the PC) and
  the glyph cache of a font family from the card (16 KiB on the C3, 32 KiB on the X4 Pro).
  The libraries take their limits as parameters with defaults, which the application sets from
  `Limits`; every other limit is a constant, as it is the same on every board (most decide the
  pages, which must be the same everywhere, or only stop damaged input). Later stages add the
  layout window, image budgets and page pre-rendering.
- A zip archive (an EPUB book too) is opened once per book into an index of 8 bytes an entry:
  the hash of each name and where its record is. A lookup reads the records with that hash
  (one, but for a collision; at most four) and compares their names; the directory is never
  kept, and no file stays open between lookups. A book of 2000 files
  is laid out reading 347 KB of its directory instead of 41 MB, with 130 KiB less heap at the
  peak.
- On the X4 Pro a custom global allocator sends blocks of 16 KB and more to PSRAM and smaller
  ones to internal RAM while 64 KB of it stay free for ESP-IDF drivers; each kind of memory gives
  way to the other when it runs out. Wi-Fi and lwIP buffers also go to PSRAM.
- On the C3 boards (no PSRAM) the Wi-Fi driver is brought up only when a screen needs it and torn
  down afterwards, so its memory returns while reading. Reading and the network are exclusive
  there (`Limits::book_with_radio`, false on `Lite`): the step that first asks for the radio
  closes the open book, its place saved, and the reader, its pages, pictures, the archive and
  parser of a layout under way and the glyph cache of a family from the card go before the
  driver starts; when the network screen is left and the driver is gone, the book opens again
  on its place from its cached pages, under the screens that were over it. The two are never in
  memory together, except in the remote image, whose held link keeps the driver. With the radio
  on this frees about 80 KiB on the X3 for a book whose layout is under way (`just heap`). One
  network service runs at a time. The X4 Pro keeps the book open.
- Fonts are `.epdfont` files (the format is specified in paperust-fonts: version 2 is a
  directory of sections with advances in sixteenths of a pixel, kerning classes (a matrix, or
  sparse rows of the pairs that kern) and names;
  version 1 is still read). The built-in faces are read in place from flash. A family from the
  card is read in place too, its glyphs as the pages need them, through a glyph cache that its
  faces share (16 KiB on the C3, 32 KiB on the X4 Pro): the novel in such a family peaks at
  170 KiB of heap on the X3, where reading the family whole took 432 KiB. If its file stops
  reading, the book opens again with the built-in font.
- Images are decoded row by row: memory depends on the width, not the height. Every decoder
  is a `RowSource` and one `Pipeline` scales, tones, dithers and encodes the rows of any of them.
  A `MemoryBudget` per board bounds every conversion (`Limits::image_memory` and
  `image_max_size`: 120 KiB and 2048 × 3072 on the C3, 1 MiB and 8192 × 8192 on the X4 Pro);
  each decoder estimates its memory from the header and refuses a larger image before it
  allocates. The PNG decoder needs about 44 KiB besides one scanline and a row of gray (the
  inflater of `miniz_oxide`, the one of the zip archives, is the only one in the firmware).
- Heap peaks measured with `just heap` (above the frame buffer): about 100 KiB for the
  first opening and full layout of a 1 MB EPUB novel, about 140 KiB for an EPUB with PNG images,
  and for the custom sleep image at 2048 × 3072 (above the frame and the font table) 57 KiB for a
  baseline JPEG, 77 KiB for an RGBA PNG and 103 KiB for a progressive JPEG.

## Data on the card

| What                                           | Where                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Settings                                       | `/.config/paperust/settings.txt`                                                                                   |
| Last book, recent books, statistics            | `last-book.txt`, `recent.txt`, `reading-stats.txt`                                                                 |
| Book cache, place, bookmarks, covers           | `cache/<hash>/`: `pages.bin`, `notes.bin` (where the note bodies of an FB2 book are), `cache.txt`, `sections.txt`, `position.txt`, `bookmarks.txt`, `cover.bmp`, `thumb.bmp`, `images/` |
| Wi-Fi networks, Calibre password and device id | `wifi.txt`, `calibre.txt`, `calibre-device.txt`                                                                    |
| Hotspot password, key of the LocalSend certificate | `hotspot.txt`, `localsend.txt`                                                                 |
| Fonts                                          | `fonts/<family>/regular.epdfont`, `bold.epdfont`                                                                   |
| Hyphenation patterns of other languages        | `hyphen/<language>.hyph` (put there by the user; `cache.txt` of a book records the files it used)                  |
| Custom sleep image, its frame and its record   | `sleep/image`, `sleep/frame.bmp`, `sleep/frame.src`                                                                |
| App saves                                      | `apps/2048.txt`                                                                                                    |
| PapyriX files imported, question not answered  | `papyrix-import.txt`                                                                                               |
| Received files and printouts                   | `/received`, `/printouts`                                                                                          |

Files are written to a temporary file and renamed into place. FAT cannot rename over an existing
file, so replacements keep the old copy as `.bak` until the new one is in place, and leftovers of
interrupted transfers are swept at start. The reader's own files go through
`Storage::write_durable`: the temporary file is flushed with fsync before the old file moves to
`.bak`, and a read falls back to the backup when the file is missing. Its tests write every one
of these files on a card in memory that fails or loses its power at each operation in turn, and
check that the old or the new content reads back.
