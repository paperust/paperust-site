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
- **Drivers over `embedded-hal` 1.0.** Panel drivers use `SpiDevice`, `OutputPin`, `InputPin` and
  `DelayNs`, so their command sequences are checked on the PC against a recording mock.
- **Boards as Cargo features**, not preprocessor targets: `x4pro`, and `xteink-c3` for one image
  that serves the X3 and the X4.
- **No `unsafe`** in the library crates (`unsafe_code = "forbid"`). In the firmware it appears
  only in calls into ESP-IDF, each with a `SAFETY` comment.
- **Fixed limits.** Every buffer that depends on input has a documented limit; there is no
  `unwrap` or unchecked index on file data.

## Repositories

Paperust is split into small repositories under [github.com/paperust](https://github.com/paperust),
one per layer, so that each library builds, tests and fuzzes on its own. The application
repository holds only what is specific to the device:

| Repository | Contents |
| --- | --- |
| [paperust](https://github.com/paperust/paperust) | the ESP-IDF firmware (`firmware/paperust-fw`), the PC simulator (`bins/paperust-sim`), the PapyriX data migration tool (`bins/paperust-migrate`), the C++ oracle and heap tools, the plan and design notes (`docs/`) |
| [paperust-app](https://github.com/paperust/paperust-app) | the application: screens, reader, library, settings, apps, network screens, migration logic |
| [paperust-ui](https://github.com/paperust/paperust-ui) | UI elements, themes, keyboard, home and clock views |
| [paperust-gfx](https://github.com/paperust/paperust-gfx) | renderer: orientations, text, images, grayscale planes |
| [paperust-platform](https://github.com/paperust/paperust-platform) | contracts shared by the simulator and the firmware: boards, display, input, touch, battery, RTC, front light, firmware image check |
| [paperust-formats](https://github.com/paperust/paperust-formats) | EPUB 2/3 with CSS, FB2, HTML, Markdown, TXT, ZIP, covers |
| [paperust-layout](https://github.com/paperust/paperust-layout) | line breaking, justification, pagination, encodings, the `ContentParser` trait |
| [paperust-hyphen](https://github.com/paperust/paperust-hyphen) | hyphenation at explicit hyphens and by Liang patterns for seven languages |
| [paperust-fonts](https://github.com/paperust/paperust-fonts) | the `.epdfont` format, font families, the built-in fonts |
| [paperust-text](https://github.com/paperust/paperust-text) | UTF-8 decoding of untrusted text, NFC, Thai and Arabic shaping |
| [paperust-epd](https://github.com/paperust/paperust-epd) | panel bus, panel probe, drivers: UC8279 and UC8179 (X4 Pro), UC8279 and UC8253 (X3), SSD1677 (X4) |
| [paperust-image](https://github.com/paperust/paperust-image) | BMP, baseline and progressive JPEG, PNG; dithering and scaling, row by row |
| [paperust-net](https://github.com/paperust/paperust-net) | web server, Calibre, LocalSend, IPP, mDNS, SNTP |
| [paperust-site](https://github.com/paperust/paperust-site) | this documentation site |

The split is in progress: today `paperust-app`, `paperust-ui`, `paperust-gfx` and
`paperust-platform` are still crates in the `paperust` repository (`crates/`), and `paperust-text`,
`paperust-fonts`, `paperust-hyphen`, `paperust-layout` and `paperust-formats` are crates of one
`paperust-book` repository, which goes away once they have their own. `paperust-epd`,
`paperust-image` and `paperust-net` are already separate.

The libraries are regular Cargo dependencies; see
[Building](/developers/building/#library-repositories) for working on several of them together.

## The firmware repository

```text
firmware/paperust-fw       ESP-IDF firmware (separate Cargo workspace, built in Docker)
bins/paperust-sim          PC simulator
bins/paperust-migrate      PapyriX data migration
crates/                    paperust-platform, -gfx, -ui, -app until they move out
fuzz/                      cargo-fuzz targets that go through the renderer (bmp, epdfont)
tools/oracle               builds and runs the C++ reference tools
tools/heap                 heap measurements under valgrind
tools/otadata.py           builds and decodes the OTA boot-slot selector
tools/siblings             the shared Cargo [patch] configuration for side-by-side checkouts
testdata/golden            golden outputs of the renderer, UI scenes and migration
docs/                      plan, task list, navigation, firmware update notes, interface design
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
5. **Panel driver** (`paperust-epd`).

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
| Received files and printouts                   | `/received`, `/printouts`                                                                                          |

Files are written to a temporary file and renamed into place. FAT cannot rename over an existing
file, so replacements keep the old copy as `.bak` until the new one is in place, and leftovers of
interrupted transfers are swept at start.
