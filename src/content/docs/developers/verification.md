---
title: Verification and fuzzing
description: How the output of Paperust is checked against committed snapshots, the hostile corpus and fuzzing.
---

Page numbers, and the bookmarks tied to them, depend on pixel widths, and a panel driver that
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
| `paperust-formats` | page layout of the test books (`testdata/golden/pages`) |
| `paperust-hyphen` | hyphenation tries (`assets/`) and break points (`testdata/golden/hyphen`) |
| `paperust-text` | NFC and shaping (`testdata/golden/text`) |
| `paperust-epd` | panel bus traces (`testdata/golden/epd`) |
| `paperust-drivers` | BQ27220 capacity writes (the `ORACLE_*` constants of the `bq27220` tests) |
| `paperust-image` | BMP, JPEG and PNG conversions and their frames (`testdata/golden/images`) |
| `paperust` | PapyriX settings files (`paperust-app`, `testdata/papyrix`), UI element scenes (`paperust-ui`, `testdata/golden/ui`), text scenarios (`paperust-gfx`, `testdata/golden/gfx`), the built-in fonts (`paperust-builtin-fonts`, `assets/`) |

Tests that need the data of another repository (the books and page snapshots of
`paperust-formats`, the images of `paperust-image`) read it from the sibling checkout, through the
directories that the shared Cargo configuration sets. `paperust-layout` has no snapshots of its
own: its page tests read those of `paperust-formats`.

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
layout's own; PNG colours turn gray by the full BT.601 formula instead of truncating each channel.

## Hostile books

`testdata/books/hostile` in `paperust-formats` holds broken books made by `tools/gen_books.py`:
truncated, empty and garbage files, honest and lying zip bombs, an EPUB chapter of 100 MiB of spaces, a spine of
50 000 references to one document, nesting a million deep in HTML, FB2, EPUB and Markdown, a
"billion laughs" document, a 4 MiB style sheet with 3000 rules, a zip with a false entry count,
words of 200 letters, UTF-16 with and without a BOM.

The test opens each one as the library does and reads it to the end in batches of 5 pages: it must
end in a book or an error, without a panic, within a minute. Reading runs in a separate thread, so
a hang inside one call is caught too.

## Fuzzing

Each repository fuzzes the code it owns with `just fuzz` (every target for 300 s in parallel)
or `just fuzz 60 TARGET…` (named targets for 60 s):

| Repository | Targets |
| --- | --- |
| `paperust-formats` | `zip`, `fb2`, `markdown`, `txt`, `html_normalizer`, `html_chapter`, `opf`, `toc`, `css`, `epub` |
| `paperust-image` | `jpeg`, `png` |
| `paperust-net` | `http` (the HTTP core) |
| `paperust` (`crates/paperust-gfx/fuzz`) | `bmp`, `epdfont` (through the renderer) |
| `paperust` (`crates/paperust-web/fuzz`) | `http` (the routes of the web file manager) |

- `cargo fuzz` runs on the stable `rustc` of the dev shell through `RUSTC_BOOTSTRAP=1`, without a
  sanitizer: the crates have no `unsafe` code, so the fuzzer looks for panics, hangs and memory
  growth.
- Memory is capped at 256 MB (`-rss_limit_mb`) and each input at 10 s (`-timeout`).
- Seeds come from the test books (including the hostile ones), images and fonts; the `http`
  targets have no seed corpus and start from an empty one; new inputs go to
  `fuzz/corpus/<target>`, findings to `fuzz/artifacts/<target>` and logs to `fuzz/logs`.

A finding of the fuzzer: `quick-xml` keeps the names of all open elements, so a document of a million
unclosed `<div>` took tens of megabytes. Every XML parser now caps open elements at 10 000 or
64 KiB of names.

## Heap

```sh
nix develop -c just heap
```

runs the simulator on the X3 and X4 profiles (books, pictures, the custom sleep image at the
largest size the reader converts) and the network sessions under valgrind massif in a
Linux container, and writes the peak heap table to `out/heap/heap.txt`. This stands in for a
memory-limited allocator and feeds the decision on the feature set of the C3 boards.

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

## On the device

What is verified on a device and what is not yet is on the [Roadmap](/roadmap/). Device checks
use the USB log (`just monitor`) and checklists recorded per feature in the plan.
