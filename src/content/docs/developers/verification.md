---
title: Verification and fuzzing
description: How the output of Paperust is compared with PapyriX code built on a PC, the hostile corpus and fuzzing.
---

Page numbers, and the bookmarks tied to them, depend on pixel widths, and a panel driver that
sends one wrong command can leave ghosting or hang the refresh. So wherever Paperust shares
behaviour with PapyriX, its output is compared with the output of PapyriX code built on a PC (the
"oracles"). Behaviour that differs on purpose is recorded with its reason (see
[Compared with other firmwares](/differences/)); layout is never "improved" without that record.

## Oracles

The oracles build from a `papyrix-reader` checkout next to the repositories (or `PAPYRIX_CPP`) in
a Linux container, because their CMake files need GNU ld. Each repository makes the goldens of
its own tests with `just oracle`:

| Repository | Command | Goldens |
| --- | --- | --- |
| `paperust` | `just oracle build`, `screens`, `pages BOOK`, `cpp-tests` | `reader-test` and `papyrix-screens`; UI scenes and page dumps for inspection; the C++ unit tests |
| `paperust-formats` | `just oracle` (`golden`) | page layout of the test books (`testdata/golden/pages`) |
| `paperust-hyphen` | `just oracle` (`hyphen`) | hyphenation tries and break points (`testdata/golden/hyphen`) |
| `paperust-text` | `just oracle` (`text`) | NFC and shaping (`testdata/golden/text`) |
| `paperust-epd` | `just oracle` | panel bus traces (`testdata/golden/epd`) |
| `paperust-image` | `just oracle` | BMP, JPEG and PNG conversions and their frames (`testdata/golden/images`) |

Each oracle lives in the repository whose tests read its goldens. Tests that need the data of
another repository (the books and page goldens of `paperust-formats`, the images of
`paperust-image`) read it from the sibling checkout, through the
directories that the shared Cargo configuration sets.

The goldens are committed and the Rust tests compare against them, so `just check` runs without
Docker.

The crates of the `paperust` repository (`crates/`) have frozen goldens and no oracle: the
migration data files (`paperust-app`, `testdata/golden/migrate`), the UI element scenes
(`paperust-ui`, `testdata/golden/ui`), the text scenarios (`paperust-gfx`, `testdata/golden/gfx`)
and the BQ27220 capacity writes (`paperust-platform`, constants of the `xteink_c3_power` tests)
were made once by C++ oracles, as were the built-in fonts (`paperust-builtin-fonts`, `assets/`), whose programs stay in the history of the former repositories,
and are now the project's own snapshots (Paperust keeps no compatibility with PapyriX).
`paperust-layout` has no oracle of its own: its page tests read the page goldens of
`paperust-formats`.

| Area           | Oracle                                                          | Comparison                                                                                 |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Page layout    | `reader-test --dump`, built with the real image converters      | page breaks line by line, image positions, for every format and every batch size           |
| Panel drivers  | the C++ drivers on test stubs, recording the bus                | bus traffic byte by byte, with a failure injected at every wait                            |
| Panel probe    | the C++ classifier                                              | 4000 generated panel replies                                                               |
| Images         | `ImageConverter`, picojpeg, the progressive JPEG decoder, pngle | output BMPs byte by byte, and the same refusals                                            |
| Fonts and text | the C++ renderer                                                | reference frames and text metrics bit by bit                                               |
| UI             | the C++ UI elements and views                                   | scenes pixel by pixel (the five keyboard scenes are generated but not yet compared)        |
| Hyphenation    | the C++ library                                                 | 7416 cases: 309 words in 12 language settings, with and without fallback breaks            |
| NFC, shaping   | the C++ helpers                                                 | 335 NFC cases; 65 Arabic and 65 Thai lines, including broken bytes                            |
| Migration      | the C++ serialization code                                      | files of a `/.papyrix` folder read back                                                    |
| Network cores  | the C++ unit tests                                              | all cases of the IPP and LocalSend tests; Calibre exchanges derived from the C code |

Where the oracle and the device differ, the notes say so. For example, the reference `reader-test`
measures words by the sum of glyph advances while the firmware measures the drawn glyph box: the
layout takes the method as a parameter, the tests compare in the oracle's mode, and the box mode
is checked separately against the real renderer.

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
  targets have no seed corpus and starts from an empty one; new inputs go to
  `fuzz/corpus/<target>`, findings to `fuzz/artifacts/<target>` and logs to `fuzz/logs`.

A finding of the fuzzer: `quick-xml` keeps the names of all open elements, so a document of a million
unclosed `<div>` took tens of megabytes. Every XML parser now caps open elements at 10 000 or
64 KiB of names.

## Heap

```sh
nix develop -c just heap
```

runs the simulator on the X3 and X4 profiles and the network sessions under valgrind massif in a
Linux container, and writes the peak heap table to `out/heap/heap.txt`. This stands in for a
memory-limited allocator and feeds the decision on the feature set of the C3 boards.

## On the device

What is verified on a device and what is not yet is on the [Roadmap](/roadmap/). Device checks
use the USB log (`just monitor`) and checklists recorded per feature in the plan.
