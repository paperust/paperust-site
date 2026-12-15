---
title: Migrating from PapyriX
description: Carry PapyriX settings, recent books, reading statistics, Wi-Fi networks and the 2048 game over to Paperust with paperust-migrate.
---

Paperust keeps its own data in `/.config/paperust/` and never writes to the PapyriX data folder
`/.papyrix/`. Both firmwares can therefore use one card without spoiling each other's data. The
only PapyriX file it reads while it runs is the Wi-Fi list (see [below](#wi-fi-networks)); without
migration Paperust otherwise starts from a clean slate.

`paperust-migrate` is a PC tool in the Paperust repository that converts the PapyriX data on a
card. It only reads `/.papyrix/`, and it never overwrites a Paperust file that already exists, so
running it twice changes nothing.

## Run it

Put the SD card in a card reader, then, in a clone of the repository:

```sh
nix develop -c cargo run -p paperust-migrate -- --sd /Volumes/SDCARD --dry-run
nix develop -c cargo run -p paperust-migrate -- --sd /Volumes/SDCARD
```

- `--sd DIR` is the root folder of the card.
- `--dry-run` only reports what would be moved.

The tool prints one line per PapyriX file: how many entries were (or would be) moved, `not on the
card`, `exists, kept` when the Paperust file is already there, `damaged, not moved`, or `cannot
write`. It exits with status 1 if something could not be read or written, and with status 1 and
`nothing to move` if the card has no `/.papyrix` folder.

## What is moved

| PapyriX file                      | Paperust file               | Notes                                                               |
| --------------------------------- | --------------------------- | ------------------------------------------------------------------- |
| `settings.bin` (versions 3 to 19) | `settings.txt`              | see [Settings](#settings)                                           |
| `settings.bin`                    | `last-book.txt`             | only if PapyriX would open that book at start and it is on the card |
| `recent.bin`                      | `recent.txt`                | up to 10 books; the page is not known, so each starts at page 1     |
| `reading-stats.bin`               | `reading-stats.txt`         | time, sessions and progress per book; pages turned start at 0       |
| `reading-stats.bin`               | `position.txt` of each book | the place in the book, as a percentage (see below)                  |
| `apps/2048.bin`                   | `apps/2048.txt`             | a finished game is not moved                                        |
| `apps/clock.txt`                  | `settings.txt`              | clock format, date format, time zone, clock on battery              |
| `wifi.bin`                        | `wifi.txt`                  | saved networks and passwords                                        |

### Wi-Fi networks

Wi-Fi networks are also taken over automatically: at every start, while neither `wifi.txt` nor its
backup exists, Paperust reads `/.papyrix/wifi.bin` (or `wifi.bin.bak`). The PapyriX file stays in
place for PapyriX.

### Settings

Values out of range keep the Paperust default. Values with no exact match are mapped:

- centre and right alignment become `Left`;
- the widest line spacing becomes `Wide`;
- the first-line indent follows PapyriX's indent levels (`None`, `Normal` or `Large`);
- every sleep screen other than the cover becomes `Text`;
- auto-sleep, the front light timer and smooth front light are moved.

Page margins, the interface language and the books folder keep their Paperust defaults. The fonts
of a PapyriX theme are not moved. Front light brightness and warmth are not moved: PapyriX keeps
them in NVS, not on the card.

### Place in the book

The exact PapyriX position (`progress.bin`) and its bookmarks are not moved. PapyriX names its
per-book folders after a hash of the path computed on the 32-bit ESP32, and its chapter is a
spine item rather than a table-of-contents entry as in Paperust.

Instead, the fraction read from `reading-stats.bin` is written to the book's `position.txt` as a
percentage. When the book is first opened, Paperust lays it out in full and opens it at that
percentage, then saves the page it found. A large book therefore opens noticeably slower once.
If Paperust already has a reading position for the book, it is kept. If `reading-stats.txt`
already exists, this step is skipped entirely.

## Not moved

- Page caches and converted images: Paperust rebuilds them on the first opening.
- Exact positions and bookmarks, as above.
- Saves of Lights Out, Sokoban and Go: Paperust does not have these games yet.
- The other direction. The plan mentions a `--reverse` mode; it does not exist yet.
