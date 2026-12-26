---
title: Verification and fuzzing
description: How the output of Paperust is checked against committed snapshots, the hostile corpus and fuzzing.
---

Page numbers, and the pages the saved places lead to, depend on pixel widths, and a panel driver that
sends one wrong command can leave ghosting or hang the refresh. So the output of Paperust is
compared with committed snapshots: page breaks line by line, panel bus traffic byte by byte,
images and UI scenes pixel by pixel. A change that alters a snapshot updates it on purpose and
says why.

## Snapshots

The first snapshots were made by C++ programs built from the PapyriX sources on a PC (the
"oracles"). Paperust keeps no compatibility with PapyriX, so the oracles are gone: their programs
stay in the history of the repositories, and the snapshots are the project's own. Every
repository keeps the snapshots its tests read:

| Repository | Snapshots |
| --- | --- |
| `paperust-formats` | the document events of the test books and generated inputs, as digests (`tests/events.rs`) |
| `paperust-hyphen` | hyphenation tries (`assets/`) and break points (`testdata/golden/hyphen`); the pattern files of `patterns/`, converted again from the pinned TeX sources by `tools/hyph-convert` and compared byte for byte, and their break points compared with Liang's algorithm on the TeX patterns (word lists, the exceptions and 3000 random words a language, and with `HYPH_UTF8_TEX` every language of hyph-utf8 it converts) |
| `paperust-text` | NFC and shaping (`testdata/golden/text`) |
| `paperust-epd` | panel bus traces (`testdata/golden/epd`) |
| `paperust-drivers` | BQ27220 capacity writes (the `ORACLE_*` constants of the `bq27220` tests); its register reads are tested on a fake bus too, at the edges of their conversions and with one refused read at a time |
| `paperust-image` | BMP, JPEG and PNG conversions and their frames (`testdata/golden/images`) |
| `paperust` | page layout of the test books (`paperust-app`, `testdata/pages`, and page digests in its `tests/`), PapyriX settings files (`paperust-app`, `testdata/papyrix`), UI element scenes (`paperust-ui`, `testdata/golden/ui`), text scenarios (`paperust-gfx`, `testdata/golden/gfx`), the built-in fonts (`paperust-builtin-fonts`, `assets/`; `.epdfont` version 2 with the same bitmaps and whole advances as version 1, the reader faces with the fractional advances and kerning of Roboto, reproduced byte for byte by `just fonts-check`) |

Tests that need the data of another repository (the books of `paperust-formats` and the
generated books of its `tests/corpus/mod.rs`, the images of `paperust-image`) read it from the
sibling checkout, through the directories that the shared Cargo configuration sets; the page
snapshots of the books are in `paperust-app` (`crates/paperust-app/testdata/pages`). `paperust-layout` has no snapshots of its
own: its paginator is tested on scripted events, and the pages of whole books are compared in
`paperust-app`, which pairs the parsers with the paginator as the reader does; `paperust-formats`
keeps the events of the same books, with no fonts. When plain text moved onto the document events,
a differential test compared the old and the new parser on every text file of the test books and
45 generated texts, in five layouts and four batch sizes, batch by batch and byte for byte; the
digests of those pages stay in `tests/txt.rs`, now of `paperust-app` (they moved there unchanged
when the parsers stopped laying out pages). Markdown did the same with
every Markdown file of the test books and 64 generated texts; the two agreed except where the old
parser's pages depended on the batch size, and its digests stay in `tests/markdown.rs`. FB2 did
the same with the 14 FB2 books of the test books (zipped, with pictures, hostile) and 80 generated
ones (Windows-1251, broken markup, long paragraphs, random); the two agreed except where the old
parser's pages depended on the batch size, and its digests stay in `tests/fb2.rs`. HTML and EPUB
did the same with the 19 HTML and EPUB files of the test books (hostile ones among them), 67
generated documents both as HTML files and as one-document EPUB books, nine books of many
documents and four documents in an archive, in six layouts and four batch sizes (3984 runs,
383,891 pages); the two agreed except where the old parser's pages depended on the batch size
and in the progress after some batches, and the digests stay in `tests/html_digests.rs`.

What the snapshots hold, and where the first ones came from:

| Area            | Made by                                                                        | Comparison                                                                          |
| --------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Page layout     | `reader-test --dump`; now the Rust layout itself                               | page breaks line by line, image positions, for every format and every batch size    |
| Panel drivers   | the C++ drivers on test stubs, recording the bus                               | bus traffic byte by byte, with a failure injected at every wait                     |
| Panel probe     | the C++ classifier                                                             | 4000 generated panel replies                                                        |
| Images          | `ImageConverter`, picojpeg, the progressive JPEG decoder, pngle; PNGs now Rust | output BMPs byte by byte, and the same refusals                                     |
| Fonts and text  | the C++ renderer                                                               | reference frames and text metrics bit by bit                                        |
| UI              | the C++ UI elements and views                                                  | scenes pixel by pixel (the five keyboard scenes are generated but not yet compared) |
| Hyphenation     | the C++ library                                                                | 7416 cases: 309 words in 12 language settings, with and without fallback breaks     |
| NFC, shaping    | the C++ helpers                                                                | 335 NFC cases; 65 Arabic and 65 Thai lines, including broken bytes                  |
| Settings import | the C++ serialization code                                                     | PapyriX `settings.bin` files of versions 7 and 19 read back                         |
| Network cores   | the C++ unit tests                                                             | all cases of the IPP and LocalSend tests; Calibre exchanges derived from the C code |

Where Paperust changes behaviour on purpose, the snapshots are regenerated from Rust with
`just bless` (the tests write their output over the snapshots when `PAPERUST_BLESS` is `1`) and
the change is reviewed in the diff. So far: the layout measures words as the device draws them
and hyphenates plain text with the hyphenation setting, so the page snapshots are the Rust
layout's own, since layout version 3 they have its widow and orphan control, and since version
4 its bidi, CJK line breaks, fractional advances and kerning; PNG colours
turn gray by the full BT.601 formula instead of truncating each channel. A change of layout
version is checked rule by rule: `tests/typesetting.rs` of `paperust-app` lays out every book of
the corpus with each rule alone and checks that the text is the same, that the rule changes only
what it should (bidi only books with right-to-left text, the CJK breaks only books with CJK
text), and that places saved before open on their words. The pages of the version before stay
as digests, unchanged, the baseline the next version is compared with. Version 5, the
typographic scale, is checked the same way by `tests/scale.rs`, measured with the four sizes of
the built-in reader face: the heading sizes change exactly the books with a heading of the first
two levels, the sizes, line heights and small capitals of CSS only the books whose markup or
style sheet gives them, and joining a word cut by markup only the books with such words; with
small capitals the text is compared in capitals.

## Hostile books

`testdata/books/hostile` in `paperust-formats` holds broken books made by `tools/gen_books.py`:
truncated, empty and garbage files, honest and lying zip bombs, an EPUB chapter of 100 MiB of spaces, a spine of
50 000 references to one document, nesting a million deep in HTML, FB2, EPUB and Markdown, a
"billion laughs" document, a 4 MiB style sheet with 3000 rules, a zip with a false entry count,
words of 200 letters, UTF-16 with and without a BOM.

The test of `paperust-app` opens each one as the library does and reads it to the end in batches
of 5 pages: it must end in a book or an error, without a panic, within a minute; the test of
`paperust-formats` pulls the events of each to the end the same way. Reading runs in a separate
thread, so a hang inside one call is caught too.

## Fuzzing

Each repository fuzzes the code it owns with `just fuzz` (every target for 300 s in parallel),
`just fuzz 60 TARGET…` (named targets for 60 s) or `just fuzz-all SECONDS` (every target for
SECONDS, the recipe the CI is to run with a short budget once it runs). Every parser of bytes
from the network has a target:

| Repository | Targets |
| --- | --- |
| `paperust-formats` | `zip` (every listed name looked up again, and the archive within small limits), `fb2`, `markdown`, `txt`, `html_normalizer`, `html`, `opf`, `toc`, `css`, `css_book`, `epub` (the events, without layout) |
| `paperust-image` | `jpeg`, `png`, `bmp` (BMP rows and conversion with every dithering, within two budgets), `pipeline` (any size, target size, dithering, tone and linear light through the pipeline: a complete BMP of the size announced) |
| `paperust-net` | `head` (the head parser of the HTTP core, whole and read in pieces), `chunked` (the chunk decoder, whole, in pieces and in place), `http` (the web server: request line, headers, query, multipart forms), `mdns` (the mDNS packet parser with its compression pointers, and the responder answering any packet), `ipp` (the printer end to end: attributes, then URF or PWG raster through the scaler; every row in the letterbox, every response parses again), `ipp_attributes` (the IPP request parser, and requests the response writer encodes parsed back), `raster` (the URF and PWG decoder, and pages encoded by the target decoded back), `localsend_json` (the prepare-upload body, and its entries written back as JSON), `localsend_query` (the route and query of a LocalSend request target), `calibre` (a Calibre session over an in-memory card: replies well formed, files closed and inside the books folder), `calibre_json` (the Calibre key search, deletions, error texts, book metadata, the discovery answer), `sntp` (the SNTP answer), `names` (names and paths from a browser), `opds` (feeds of a catalog, search descriptions and the links in them) |
| `paperust-hyphen` | `pattern_file` (a pattern file read whole and in pieces, its length and checksum fixed or not, and every word hyphenated by a file that reads) |
| `paperust` (`crates/paperust-app/fuzz`) | `book_txt`, `book_markdown`, `book_fb2`, `book_html`, `book_epub` (a book opened and laid out by the paginator to its end, the first notes it finds laid out alone, the targets of its first links found, and a search for the longest word of its first page in batches of seven matches, with the pattern files of paperust-hyphen on the card at the limits of the C3), `book_fb2_images`, `book_epub_images` (the same with the pictures converted), `book_pages` (the page cache read from damaged files, pages with notes, links and the cells of tables), `search` (a query and a text through the folded search of paperust-text, against a plain search of the folded text), `settings` (the text of a `settings.txt` read, written and read again as the same settings, and the offset of its time zone at any moment) |
| `paperust` (`crates/paperust-gfx/fuzz`) | `bmp`, `epdfont` (`.epdfont` version 1 and 2 read from memory and in place through a glyph cache of 4 KiB, kerning, names, and drawing with whole and fine spacing through the renderer), `shape` (hostile text through bidi, line breaking and the shaper, measured and drawn as the reader does) |
| `paperust` (`crates/paperust-web/fuzz`) | `http` (the routes of the web file manager) |
| `paperust` (`crates/paperust-platform/fuzz`) | `firmware` (the check of an update image and its signature, on arbitrary bytes and on images it lays out and signs: the same verdict read whole and in pieces, the slot written with exactly the bytes checked, a byte changed after signing refused) |
| `paperust` (`crates/paperust-remote/fuzz`) | `remote_rle` (the PackBits decoder of a frame uploaded in display mode), `remote_script` (the input script of the remote API) |

- `cargo fuzz` runs on the stable `rustc` of the dev shell through `RUSTC_BOOTSTRAP=1`, without a
  sanitizer: the crates have no `unsafe` code, so the fuzzer looks for panics, hangs and memory
  growth.
- Memory is capped at 256 MB (`-rss_limit_mb`) and each input at 10 s (`-timeout`).
- Seeds come from the test books (including the hostile ones), images and fonts (the built-in
  faces of version 2 and a face of version 1; no fonts for `paperust-formats`); the network
  targets and the firmware and remote targets get theirs from `fuzz/seeds.py`, which writes the
  test vectors of their crate to `fuzz/seeds/<target>`; the `http` target of paperust-web starts
  from an empty corpus. New inputs go to `fuzz/corpus/<target>`, findings to
  `fuzz/artifacts/<target>` and logs to `fuzz/logs`.
- Most targets read their input in pieces of a size its first byte picks and check that the
  pieces change nothing, and check cheap invariants: fields within their buffers, every page
  ended, every reply well formed, and round trips where an encoder exists.

A finding of the fuzzer: `quick-xml` keeps the names of all open elements, so a document of a million
unclosed `<div>` took tens of megabytes. Every XML parser now caps open elements at 10 000 or
64 KiB of names.

## Heap

```sh
nix develop -c just heap
```

runs the simulator on the X3 and X4 profiles (books, an EPUB of 2000 files, pictures, a novel
in a font family from the card, the popup of a note in FB2 and EPUB, also while the book is
still laid out, a large EPUB book with notes opened cold with a note, a link followed far into
a large EPUB and FB2 book opened cold and back, a search of a large EPUB and FB2 book opened
cold and its match in the last chapter, a search that fills the matches kept and its last match,
a large EPUB and FB2 book with many tables and one of 1500 rows opened cold and warm, a large
EPUB and FB2 book in Polish and in Dutch opened cold and warm with its pattern file on the card
and without it, the custom sleep image at the largest size the reader converts,
its web server with a novel open and its time synced, the heap then held with the radio on) and
the network sessions under
valgrind massif in a Linux container, and writes the peak heap table to `out/heap/heap.txt`:
the exact peak among 1000 snapshots, without the simulator's own copies of the shown frame. This stands in for a
memory-limited allocator and feeds the decision on the feature set of the C3 boards.

## Golden trace

```sh
tools/golden/baseline.sh 1366c99   # a commit of main: its simulator and two runs of the trace
tools/golden/check.sh 1366c99      # this checkout against it
```

run 1039 scripts in the simulator (every screen by hand-written walks, chapter jumps, font and
margin changes and restarts in the middle of a book, the time synced from an open book, notes
opened from the book menu and by a tap, links followed and returned from, searches typed on the
keyboard with their matches, next and previous, and seeded random walks with touch, sleep
and power) on the X4 Pro, X4 and X3 profiles, and record the status line and a hash of every
frame. A change is compared with `main` screen by screen, and each difference it makes is
explained. The commit's simulator is built with the libraries of its time; everything goes to
`out/golden/` (`tools/golden/README.md` in the firmware repository).

## File locking

The firmware builds FatFs with `CONFIG_FATFS_FS_LOCK`: a file open for writing is not opened
again, an open file is not opened for writing, and an open file or folder is not deleted or
renamed; the call fails with `EACCES`, as the FAT VFS of ESP-IDF maps `FR_LOCKED`. The web
server, Calibre, LocalSend and the printer write the card from their own threads while the
reader reads it, and the lock keeps them from writing under an open file. `tools/fatlock` in
the firmware repository holds the same rules on the PC: a library preloaded into the test
binaries (`just test`, `just check`), the simulator (`just sim`, `just remote-smoke`) and the
simulator under the golden trace, which reports every refusal on stderr. It found that the
popup of a note searched the note index by opening it again while the layout appended to it. `PAPERUST_FATLOCK=0`
turns it off; the limit on files open at once is not emulated.

## Remote tests

The remote image (`paperust-remote`, `docs/REMOTE.md` in the firmware repository) drives the
reader over HTTP: input in the language of the simulator's `--script`, a wait until the reader is
idle, and the frame shown as PNG, PGM or the panel's own bytes. Its routes and the board wrapper
are tested on the host over real sockets on `127.0.0.1`; `bins/paperust-sim/tests/remote.rs`
runs the simulator with `--remote` and compares the frames it serves with the frames of the
headless `--script` for the same steps. `nix develop -c just remote-smoke` runs the example
client of `tools/remote` against the simulator. The same client runs tests on hardware against
the firmware's [remote image](/guides/remote/) (`just fw-remote`), by the device's address; that
is not yet done on a device. The normal images are checked not to contain the remote code
(`just fw`), and `paperust-platform` tests that the normal and the remote image install each
other.

## Device check over USB

The test image (`just fw-cable`, `docs/CABLE.md` in the firmware repository) lets a script on a
computer drive a device over its USB cable: press buttons, wait until the reader is idle, read the
frame, put files on the card, let the device sleep and wake by a timer, and read the log. Unlike the
remote image it leaves Wi-Fi and sleep to the application. It works in the folder `/paperust-test` of
the card and does not reach the rest of it.

```sh
nix develop -c just cable-check x4pro                        # on the simulator
nix develop -c just cable-check x4pro /dev/cu.usbmodem1101   # and on a device, compared
```

`tools/cable/check.py` runs the same scenario on both: settings, the library, an EPUB with JPEG and
PNG pictures, two text books, page turns, the book menu, a restart, a sleep and a book in a folder.
`--scenario all` adds nine more: a book of every format, damaged and hostile books, an archive opened as
a folder, the reading settings, the functions of the book menu, the search with the keyboard, the
pictures of the sleep screen, the import of the PapyriX settings, and 2048. It
fails when a step ends on another screen, a frame differs in one pixel, the log of the device shows a
panic or a watchdog, or the stack of the main task or of a thread was nearly used up. The
first scenario runs on the simulator in CI. The check passes on an X4 Pro; it has not yet been run on
an X3 or X4.

The input goes in after the drivers of the buttons and the touch screen, and the frame is the one given
to the panel driver, so the buttons, the wake by Power and the picture on the panel still need a
person.

## On the device

What is verified on a device and what is not yet is on the [Roadmap](/roadmap/). Device checks
use the USB log (`just monitor`) and checklists recorded per feature in the plan.

### The C3 memory measurement

The limits of the `Lite` profile for the network wait for one measurement on an X3 or an X4: how
much heap the Wi-Fi driver, lwIP and the web server leave. The C3 image writes lines like

```text
I (12345) paperust_fw_c3: heap connected: free 123456 B, lowest 100000 B, largest block 65536 B
```

`free` is the free heap now, `lowest` the lowest it has been since the start (the peak use so
far), `largest block` the largest block one allocation can get. The points are `at start`,
`with the panel and the card`, `with the shell`, `with the first screen`, `alive …` every 30 s,
`with a book open` and `with the book closed` (logged on the loop's pass after the book opens
or closes, so with its first page drawn), `before the radio`, `with the radio` (the driver up),
`connected` (the station has its address), `with the hotspot`, `serving` (the web server
listens on its thread, whose 16 KiB stack comes from the heap; as the thread ends,
`web: thread ends, N B of its 16384 B stack never used` tells how much of it was used) and `without the radio` (the driver dropped).

Each screen has marks of its own, logged as it is left: the least free heap while it was open, and
while it was opened, when the screen it replaced may still be in memory; then the same of all its
visits since the start. The screen on top says it every 30 s with `so far`. Before the sleep and
the restart of an update every screen shown since the start has a line, `sleep` (the sleep screen)
among them:

```text
I (23456) paperust_fw_c3::host: heap screen reader: lowest 61000 B, opening it 40000 B; since start 58000 B, 38000 B
I (34567) paperust_fw_c3::host: heap mark reader: lowest 58000 B, opening it 38000 B
```

1. Build the C3 image with these lines (`nix develop -c just fw xteink-c3`, signed with the
   development key: a device running a release refuses it, so install it by USB there) and install
   `out/fw/paperust-xteink-c3.bin` as `/firmware.bin` through **Settings → Device → Firmware update**
   ([Installing](/guides/installing/)). Put a novel (EPUB) and an EPUB with pictures on the
   card, and save a Wi-Fi network (**Settings → Network → Wi-Fi networks**).
2. Connect the reader by USB and keep the log in a file; starting the monitor restarts the
   reader, so each run below begins with a fresh `lowest`:

   ```sh
   nix develop -c just monitor 2>&1 | tee c3-heap-1.log
   ```

   Run 1, reading: wait on the home screen for one `alive` line, open the novel and turn ten
   pages, wait for an `alive` line, open the EPUB with pictures and turn to a picture, wait for
   an `alive` line, go back to the home screen. Hold Power to sleep, which logs the marks of the
   screens. Stop the monitor.
3. Run 2, the network (a new log, `c3-heap-2.log`): from the home screen open **Apps → File
   transfer → Recent** (or **Join Network**) and wait for the web server screen; open its address
   in a browser, enter the code, upload a book of a few MB, wait for an `alive` line, then
   **Back** to the home screen and wait for `without the radio`. Then **Apps → File transfer →
   Create Hotspot**, join the `Paperust` network from a phone, open the page, upload the book
   again, wait for an `alive` line, **Back** to the home screen and wait for
   `without the radio`.
4. Send back the lines of both logs that name the board, the version and the heap, with the
   board (X3 or X4) and anything that failed on the way:

   ```sh
   grep -hE 'Paperust |board |heap |wifi: |web: ' c3-heap-1.log c3-heap-2.log
   ```

The lines show no passwords or access codes; they hold the name of the network and the address
of the reader on it.
