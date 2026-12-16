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
- **One application, two thin binaries.** All logic lives in platform-independent crates. The
  PC simulator and the firmware are thin binaries over the same traits.
- **No platform calls in library code.** Time, files and restarts come in as parameters or
  traits; there are no global singletons for the theme, translations, the SD card or the
  renderer, only an explicit context.
- **Drivers over `embedded-hal` 1.0.** The panel bus takes an exclusive `SpiBus` with a chip-select
  `OutputPin`, and the drivers use `OutputPin`, `InputPin` and `DelayNs`, so their command
  sequences are checked on the PC against a recording mock.
- **Boards as Cargo features**, not preprocessor targets: `x4pro`, and `xteink-c3` for one image
  that serves the X3 and the X4.
- **No `unsafe`** in the library crates (`unsafe_code = "forbid"`). In the firmware it appears
  only in calls into ESP-IDF, each with a `SAFETY` comment.
- **Fixed limits.** Every buffer that depends on input has a documented limit; there is no
  `unwrap` or unchecked index on file data.

## Repositories

Paperust lives under [github.com/paperust](https://github.com/paperust). The crates that are of use
only inside Paperust (the application, the UI, the renderer, the hardware traits, the board and
platform logic, the built-in fonts and the web file manager) are in
the `paperust` repository, under `crates/`. The general-purpose libraries that any Rust program
could use have repositories of their own, so that each builds, tests and fuzzes on its own:

| Repository | Contents |
| --- | --- |
| [paperust](https://github.com/paperust/paperust) | The product: the application, UI, renderer, hardware traits, platform, built-in font and web file manager crates, the ESP-IDF firmware, the PC simulator, the oracle, heap and web tools, and the design notes |
| [paperust-formats](https://github.com/paperust/paperust-formats) | Book formats: EPUB 2/3 with CSS, FB2, HTML, Markdown, ZIP, pictures, covers and metadata |
| [paperust-layout](https://github.com/paperust/paperust-layout) | Line breaking, justification, pagination, plain text with its encodings, and the `ContentParser` trait |
| [paperust-hyphen](https://github.com/paperust/paperust-hyphen) | Hyphenation at explicit hyphens and by Liang patterns for seven languages |
| [paperust-fonts](https://github.com/paperust/paperust-fonts) | The `.epdfont` font format and font families |
| [paperust-text](https://github.com/paperust/paperust-text) | UTF-8 decoding of untrusted text, NFC composition, Thai and Arabic shaping, and language detection for hyphenation |
| [paperust-epd](https://github.com/paperust/paperust-epd) | E-paper panel bus, panel probe and drivers: UC8279 and UC8179 (X4 Pro), UC8279 and UC8253 (X3), SSD1677 (X4) |
| [paperust-image](https://github.com/paperust/paperust-image) | BMP, baseline and progressive JPEG and PNG decoding, with dithering and scaling row by row |
| [paperust-net](https://github.com/paperust/paperust-net) | Network services: HTTP server core, Calibre wireless device, LocalSend receiver, IPP printer, mDNS and SNTP |
| [paperust-site](https://github.com/paperust/paperust-site) | The documentation site, built with Astro and Starlight |

The descriptions above are the first lines of the repositories' READMEs; `just check-sync` in
this site's repository checks that they agree.

Every library is one crate at the root of its repository, with its own tests and CI; most also
carry test data, committed snapshots, generators and fuzz targets
(see [Verification](/developers/verification/)). The libraries depend on each other by git:
`text` is used by `fonts` and `hyphen`, these by `layout`, all of them and `image` by `formats`;
`epd` by `hal`, `hal` by `platform`; `platform`, `fonts`, `image` and `text` by `gfx`; `gfx`,
`platform`, `fonts` and `image` by `ui`; `ui`, `gfx`, `formats`, `layout`, `fonts`, `image`, `hal`
and `platform` by `app`; `net` uses `formats` and `text` (and `image` in its tests). `epd`,
`image` and `text` depend on no other repository. The firmware uses `app`, `epd`, `fonts`, `gfx`,
`hal`, `net` and `platform`; the simulator uses `hal` for the refresh mode of `epd`.

The libraries are regular Cargo dependencies; see
[Building](/developers/building/#library-repositories) for working on several of them together.

## The firmware repository

```text
crates/paperust-app            the application: screens, reader, library, settings, apps, network screens
crates/paperust-ui             UI elements, themes, the keyboard, the home and clock views, QR codes
crates/paperust-gfx            the renderer on the 1-bit frame buffer, in four orientations (fuzz/: fuzz targets)
crates/paperust-hal            hardware traits: Clock, UpdateSlot, and RefreshMode of paperust-epd
crates/paperust-platform       boards, input, touch, battery, RTC, front light, firmware image check
crates/paperust-builtin-fonts  the fonts built into the firmware
crates/paperust-web            the web file manager: the routes of the web server and its page (fuzz/: fuzz target)
firmware/paperust-fw           ESP-IDF firmware (separate Cargo workspace, built in Docker)
bins/paperust-sim              PC simulator
tools/heap                     heap measurements under valgrind
tools/otadata.py               builds and decodes the OTA boot-slot selector
tools/web                      HTTP limit and load checks of the web server on a reader
tools/siblings                 the shared Cargo [patch] and [env] configuration for side-by-side checkouts
docs/                          plan, task list, navigation, firmware update notes, interface design
```

## The application

`paperust-app::Shell` is a state machine of screens: home, library, book, book menu, settings, the
apps and the network screens. The platform calls it with input events and the current time and
performs the action it returns: a refresh of a given kind (full, half, fast or gray), sleep, or
nothing. The shell never touches the hardware directly.

- **Input.** Buttons are polled by a thread every 10 ms and queued, so presses are not lost while
  the main loop draws or lays out pages. `ButtonTracker` turns them into press, long press,
  repeat and release; GT911 touch frames become taps and swipes. The same code runs in the
  simulator.
- **UI.** Immediate mode: free functions draw plain view structures, and hit tests
  use the same geometry as drawing.
- **Long work** (opening a book, applying settings, laying out a book to its end) runs in steps
  through `Shell::settle`, which returns a progress frame now and then, until it returns nothing.
- **Network.** The shell asks for the radio through `NetRequest` (connect, scan, start a hotspot,
  stop) and hears back through `NetEvent`. The platform owns the radio. Calibre, LocalSend, the
  printer and SNTP run in worker threads with a stop flag and a bounded event queue, the same on
  the device and in the simulator.

## The reading pipeline

1. **Format parser** (`ContentParser`): a streaming parser per format, resumable in batches. It
   must give the same pages whatever the batch size; tests check sizes 1, 2, 5 and unlimited.
2. **Layout**: greedy line filling with hyphenation, justification, first-line indent and
   right-to-left text, in windows of 512 words, as in PapyriX.
3. **Page store** on the SD card: `/.config/paperust/cache/<hash>/pages.bin` with the chapter
   list in `sections.txt` and the place in `position.txt`. Only the current page is in memory.
   Pages stay valid while the book file (size and modification time) and the layout fingerprint
   are unchanged; the background layout continues while there is no input.
4. **Renderer** (`paperust-gfx`): a 1-bit frame buffer in four orientations, text, images and
   gray planes for smoothed text.
5. **Panel driver** (`paperust-epd`). The probe identifies the controller and `AnyPanel` holds its
   driver. `Panel::show` takes a frame (`FrameRef::Mono`, or `FrameRef::Gray4` for smoothed
   text, whose gray planes the application draws into the one frame buffer when the panel asks for
   each) and a `RefreshMode`, and returns a `PanelError` when the panel did not answer. The refresh
   mode is the one type of the application, the simulator and the drivers (`paperust-hal`
   re-exports it).

The cache folder of a book is named by a stable FNV-1a 64-bit hash of its path, computed by the
firmware itself.

## Memory

- On the X4 Pro a custom global allocator sends blocks of 16 KB and more to PSRAM and smaller
  ones to internal RAM while 64 KB of it stay free for ESP-IDF drivers; each kind of memory gives
  way to the other when it runs out. Wi-Fi and lwIP buffers also go to PSRAM.
- On the C3 boards (no PSRAM) the Wi-Fi driver is brought up only when a screen needs it and torn
  down afterwards, so its memory returns while reading.
- Images are decoded row by row: memory depends on the width, not the height. The PNG decoder
  needs about 43 KiB.
- Heap peaks measured with `just heap` (above the frame buffer): about 104 to 112 KiB for the
  first opening and full layout of a 1 MB EPUB novel, about 140 KiB for an EPUB with PNG images.

## Data on the card

| What                                           | Where                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Settings                                       | `/.config/paperust/settings.txt`                                                                                   |
| Last book, recent books, statistics            | `last-book.txt`, `recent.txt`, `reading-stats.txt`                                                                 |
| Book cache, place, bookmarks, covers           | `cache/<hash>/`: `pages.bin`, `sections.txt`, `position.txt`, `bookmarks.txt`, `cover.bmp`, `thumb.bmp`, `images/` |
| Wi-Fi networks, Calibre password and device id | `wifi.txt`, `calibre.txt`, `calibre-device.txt`                                                                    |
| Fonts                                          | `fonts/<family>/regular.epdfont`, `bold.epdfont`                                                                   |
| App saves                                      | `apps/2048.txt`                                                                                                    |
| PapyriX files imported, question not answered  | `papyrix-import.txt`                                                                                               |
| Received files and printouts                   | `/received`, `/printouts`                                                                                          |

Files are written to a temporary file and renamed into place. FAT cannot rename over an existing
file, so replacements keep the old copy as `.bak` until the new one is in place, and leftovers of
interrupted transfers are swept at start.
