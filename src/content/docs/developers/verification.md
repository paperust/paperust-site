---
title: Verification and fuzzing
description: How Paperust is checked against the C++ PapyriX code as an oracle, the hostile corpus and fuzzing.
---

The C++ firmware is the reference. Paperust ports each module literally first and compares its
output with the output of the real PapyriX code, the "oracles". Behaviour changes only after the
oracle matches, and every deliberate difference is recorded (see
[Differences from PapyriX](/differences/)). Layout is never "improved" on the way: page numbers,
and the bookmarks tied to them, depend on pixel widths.

## C++ oracles

The oracles build from a `papyrix-reader` checkout next to the repository (or `PAPYRIX_CPP`) in a
Linux container, because their CMake files need GNU ld.

```sh
nix develop -c just oracle build       # reader-test and papyrix-screens
nix develop -c just oracle golden      # page layout of testdata/books -> testdata/golden/pages
nix develop -c just oracle pages BOOK  # page dump of one book
nix develop -c just oracle screens     # UI scenes for each screen profile
nix develop -c just oracle epd-trace   # panel bus traces -> testdata/golden/epd
nix develop -c just oracle gfx         # fonts, reference frames and UI scenes
nix develop -c just oracle images      # BMP, JPEG and PNG conversions -> testdata/golden/images
nix develop -c just oracle hyphen      # hyphenation tries and reference breaks
nix develop -c just oracle text        # NFC, Thai and Arabic reference results
nix develop -c just oracle migrate     # PapyriX data files for the migration tests
nix develop -c just oracle cpp-tests   # the C++ unit tests
```

The outputs are committed under `testdata/golden`, and the Rust tests compare against them, so
`just check` runs without Docker.

| Area           | Oracle                                                          | Comparison                                                                                 |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Page layout    | `reader-test --dump`, built with the real image converters      | page breaks line by line, image positions, for every format and every batch size           |
| Panel drivers  | the C++ drivers on test stubs, recording the bus                | bus traffic byte by byte, with a failure injected at every wait                            |
| Panel probe    | the C++ classifier                                              | 4000 generated panel replies                                                               |
| Images         | `ImageConverter`, picojpeg, the progressive JPEG decoder, pngle | output BMPs byte by byte, and the same refusals                                            |
| Fonts and text | the C++ renderer                                                | reference frames and text metrics bit by bit                                               |
| UI             | the C++ UI elements and views                                   | scenes pixel by pixel                                                                      |
| Hyphenation    | the C++ library                                                 | 6480 cases: 270 words in 12 language settings                                              |
| NFC, shaping   | the C++ helpers                                                 | 296 NFC cases; 65 Arabic and Thai lines, including broken bytes                            |
| Migration      | the C++ serialization code                                      | files of a `/.papyrix` folder read back                                                    |
| Network cores  | the C++ unit tests                                              | all cases of the IPP and LocalSend tests ported; Calibre exchanges derived from the C code |

Where the oracle and the device differ, the notes say so. For example, the reference `reader-test`
measures words by the sum of glyph advances while the firmware measures the drawn glyph box: the
layout takes the method as a parameter, the tests compare in the oracle's mode, and the box mode
is checked separately against the real renderer.

## Hostile books

`testdata/books/hostile` holds 33 broken books made by `tools/gen_books.py`: truncated, empty and
garbage files, honest and lying zip bombs, an EPUB chapter of 100 MiB of spaces, a spine of
50 000 references to one document, nesting a million deep in HTML, FB2, EPUB and Markdown, a
"billion laughs" document, a 4 MiB style sheet with 3000 rules, a zip with a false entry count,
words of 200 letters, UTF-16 with and without a BOM.

The test opens each one as the library does and reads it to the end in batches of 5 pages: it must
end in a book or an error, without a panic, within a minute. Reading runs in a separate thread, so
a hang inside one call is caught too.

## Fuzzing

```sh
nix develop -c just fuzz               # every target for 300 s, in parallel
nix develop -c just fuzz 60 css png    # named targets for 60 s
```

Targets: `zip`, `fb2`, `markdown`, `txt`, `html_normalizer`, `html_chapter`, `opf`, `toc`, `css`,
`epub`, `bmp`, `jpeg`, `png`, `epdfont` and `http`.

- `cargo fuzz` runs on the stable `rustc` of the dev shell through `RUSTC_BOOTSTRAP=1`, without a
  sanitizer: the crates have no `unsafe` code, so the fuzzer looks for panics, hangs and memory
  growth.
- Memory is capped at 256 MB (`-rss_limit_mb`) and each input at 10 s (`-timeout`).
- Seeds come from the test books (including the hostile ones), images and fonts; new inputs go to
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

What the owner has checked on an X4 Pro is listed on the [home page](/#status). Device checks use
the USB log (`just monitor`) and checklists recorded per feature in the plan.
