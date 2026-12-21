---
title: Screen map
description: Every screen of Paperust, every control on it and every transition between screens, as the firmware does it now.
---

This page maps every screen of the firmware and what each button and gesture does on it, as
implemented on 2026-12-15. The source of truth is `crates/paperust-app/src/screens/` of
`paperust` (a module per screen: `Screen::event` and the transition it returns) with the stack of
screens in `shell/mod.rs` (`Shell::handle`, `Shell::apply`), the network screens in `transfer.rs`
and the settings rows in `settings.rs`.

## Devices and controls

|              | X4 Pro (ESP32-S3)                                          | X4 (ESP32-C3)                               | X3 (ESP32-C3)                                        |
| ------------ | ---------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| Screen       | 4.3″, 480 × 800, 219 ppi                                   | 4.3″, 480 × 800                             | 3.7″, 528 × 792, ≈ 257 ppi                           |
| Buttons      | Up, Down, Power                                            | Up, Down, Power, Back, Confirm, Left, Right | the same seven                                       |
| Side         | Up on the left edge; Power, and Down below it, on the right | right edge, top to bottom: Power, Up, Down  | Up on the left edge, Down on the right, Power on top |
| Below screen | touch Back key (Home), part of the GT911 controller        | a row, left to right: Back, Confirm, Left, Right | the same row                                    |
| Touch screen | yes: tap, swipe                                            | no                                          | no                                                   |
| Front light  | yes                                                        | no                                          | no                                                   |

The positions come from the "Device overview" diagrams in the Xteink guides (summary in
[references and design rules](/interface/research/#devices-by-the-xteink-documents)). Up and Down in the
table are the buttons Xteink calls Previous Page and Next Page; that the firmware sees Previous
Page as Up comes from the button names in the PapyriX firmware and has not been checked on a device.
Left and Right in the bottom row are also Previous Page and Next Page.

If the X4 Pro finds no touch controller, it loses both touch and the Back key: three buttons
remain.

Input events: a press, a short release (under 0.4 s), a long press (`⏵`, once per press), a
repeat every 150 ms while an arrow is held, a tap and a swipe. On every screen, holding **Power**
goes to sleep; on the standby clock only holding Power does anything.

## Screens

| Screen         | What it shows                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Home           | name, battery, card of the last book, buttons Read, Library, Apps, Settings                                                                    |
| Library        | books folder, `Recent/`, `..`, folders, zip archives, books                                                                                    |
| Book           | the page and the status line                                                                                                                   |
| Book menu      | Continue reading, Library, Settings, Go to, Statistics, [Brightness, Warmth], bookmark, Search in the book, [Search results, Next match, Previous match], [Return], [Notes on this page], [Links on this page], bookmarks, chapters |
| Note           | the page with a sheet over its lower two fifths: the note, "Back: close", its page `2/8` (`8/8+` cut)                                          |
| Notes list     | Back, then "Note 1", "Note *"… for each reference of the page                                                                                  |
| Links list     | Back, then each link of the page by its words, its number or "web" on the right                                                                |
| Link notice    | the address of a link out of the book, or "Link not found"                                                                                     |
| Search         | New search and the last five queries; the search keyboard (Latin, Cyrillic, digits); the results: New search with the count, each match with its text and page, Next matches |
| Settings       | Back / Apply, 14 cycling settings, Font, Books folder, Time zone, Sync time, Wi-Fi networks, Calibre password, Firmware update, [4 light rows] |
| Settings pages | saved Wi-Fi networks, Calibre password, firmware update                                                                                        |
| Go to          | 0 % to 100 % in steps of 5 %                                                                                                                   |
| Statistics     | progress, time read, sessions, pages turned                                                                                                    |
| Apps           | Back, 2048, File transfer, Calibre Sync, LocalSend, Printer                                                                                    |
| Network        | modes, scan, password keyboard, connecting, save password?, hotspot, then the service screen                                                   |
| Working        | "Opening book", "Applying settings", "Go to" with a progress bar; "Opening the note" on the X3 and X4; "Searching the book" with the matches found |
| Error          | "Cannot read" with the reason                                                                                                                  |
| Sleep          | custom image, cover or "Sleeping"; on external power, the clock                                                                               |
| PapyriX import | "Erase the imported PapyriX files from the card?" Yes / No, once after the first start imported something                                     |

### How the screens look

Frames of the [simulator](/developers/simulator/) on the X4 Pro, made by `tools/screens.py` in
the site repository. The battery shows `--%` because the simulator has no gauge, and the network
screens show the simulator's address `127.0.0.1`.

![Home screen with the cover, title and author of the last book](/screens/home.png)
![Library at the books folder with the Recent row, a folder and books](/screens/library.png)
![Book page with the page number and the file name in the status line](/screens/reader.png)

Home, Library and Book.

![Book menu: Continue reading, Library, Settings, Go to, Statistics, the front light rows, Add bookmark and the chapters](/screens/book-menu.png)
![Go to: 0 % to 100 % with the page of each step](/screens/go-to.png)
![Reading statistics of a book](/screens/statistics.png)

Book menu, Go to and Statistics.

![Settings list with the current values](/screens/settings.png)
![Apps: 2048, File transfer, Calibre Sync, LocalSend, Printer](/screens/apps.png)
![The 2048 game with touch arrows](/screens/2048.png)

Settings, Apps and 2048.

![Network modes: Join Network, Create Hotspot](/screens/network-mode.png)
![Scanned networks with signal strength; a star marks a secured network](/screens/network-list.png)
![The on-screen keyboard entering a Wi-Fi password](/screens/keyboard.png)

Network mode, network list and the password keyboard.

![Web server screen with a QR code of the address](/screens/web-server.png)
![Sleep screen with the cover of the current book](/screens/sleep-cover.png)
![Clock shown instead of sleep on external power](/screens/clock.png)

File transfer, the sleep screen and the clock on external power.

![A book page on the X3, 528 × 792](/screens/x3-reader.png)

The same book page on the X3: the wider and shorter screen gives longer lines.

## Transitions

```
Sleep ──hold Power──► Start ─┬─ PapyriX files imported, not yet asked ──► PapyriX import
                             ├─ last book opens ──► Book
                             └─ otherwise ────────► Home

PapyriX import ──Up/Left: Yes, Down/Right: No; Power, Confirm or tap answers; Back: No──► Start

Home
├─ Power, Back, tap Read/card ──► Book          (Power without a book: Library)
├─ Down, tap Library ───────────► Library ──Back at its top──► Home
├─ hold Down, tap Apps ─────────► Apps ─┬─ 2048 ──Back──► Apps
│                                       └─ File transfer, Calibre Sync, LocalSend, Printer
│                                            ──► Network ──Back──► Apps
└─ Up, tap Settings ────────────► Settings ──Back / Apply──► Home

Library ──Power/tap folder, archive, .., Recent──► Library
Library ──Power/tap book──► Working ──► Book | Error ──any button──► Library (Home if opened there)

Book ──Up/Down, tap edge thirds, swipe ←→──► next/previous page
Book ──hold Up/Down──► chapter start
Book ──Power, Back, tap middle third──► Book menu
Book ──tap a reference (X4 Pro)──► Note ──Back, Power, tap above the sheet──► Book
Book ──tap a link (X4 Pro)──► Book (the target) ──Back──► Book (the page of the link)
  Book menu ── Continue, Back, chapter, bookmark, Add/Remove bookmark ──► Book
  Book menu ── Brightness, Warmth (X4 Pro) ──► +10 % in place, wrapping
  Book menu ── Library ──► Library
  Book menu ── Settings ──► Settings ─┬─ Back unchanged ──► Book menu
  │                                   ├─ Apply, same layout ──► Book
  │                                   └─ Apply, new layout ──► Working ──► Book
  Book menu ── Go to ──► [Working: lay out to the end] ──► Go to ──percent──► Book
  │                                                         └─ Back ──► Book menu
  Book menu ── Statistics ──► Statistics ──any button, tap──► Book menu
  Book menu ── Notes on this page ─┬─ one note ──► Note ──Back, Power──► Book
                                   └─ more ──► Notes list ──note──► Note; Back ──► Book menu
  Book menu ── Links on this page ──► Links list ─┬─ link ──► [Working: lay out to it] ──► Book (the target)
                                                  ├─ link to a note ──► Note
                                                  ├─ link out, to nothing ──► Link notice ──any button──► Links list
                                                  └─ Back ──► Book menu
  Book menu ── Search in the book ──► Search: recent queries / keyboard ──► Working: searching ──► results
  │                                    └─ results ── match ──► [Working: lay out to it] ──► Book (the match underlined)
  │                                                └─ Next matches ──► Working: searching ──► results
  Book menu ── Search results, Next match, Previous match (after a search) ──► results / Book (the match)
  Book menu ── Return (after a link or a match) ──► Book (the page left)

Settings ── Sync time ──► Network (time) ──Back──► Settings
Settings ── Wi-Fi networks ──► networks ─┬─ Add ──► keyboard: name ──► password
                                         └─ network ──► Edit / Move up / Move down / Forget
Settings ── Calibre password ──► keyboard
Settings ── Firmware update ──► /firmware.bin: Power starts ──► progress ──► result / restart
```

### Settings rows

One flat list of 23 rows, 27 with the front light:

```
Back / Apply and return
Font size · Alignment · Line spacing · First-line indent · Hyphenation · Page margins ·
Text smoothing · Reading orientation · Language · Sleep screen · Clock · Date format ·
Auto sleep · Clock on battery · Theme            (Power or tap: next value, wrapping)
Font · Books folder · Time zone (UTC−12…UTC+14)  (next value, wrapping)
Sync time › · Wi-Fi networks › · Calibre password › · Firmware update ›
Brightness · Warmth · Light timer · Smooth light (X4 Pro)
```

### Network screens

```
Modes ─┬─ Back ──────────────► leave
       ├─ Recent ────────────► Connecting
       ├─ Join Network ──────► Scan list ─┬─ secured ──► Password ──Confirm──► Connecting
       │                                  └─ open ────────────────────────────► Connecting
       └─ Create Hotspot ────► Starting hotspot ──► service screen
Connecting ─┬─ joined, web server, new network ──► Save password? ──► service screen
            ├─ joined ───────────────────────────► service screen
            └─ failed ───────────────────────────► Scan list
Service screen: web server address, Calibre, LocalSend, Printer, time sync ──Back──► leave
```

## Screen and input

`—` means nothing happens.

| Screen     | Up / Down          | hold Up / Down | Power             | Back            | Confirm   | Left / Right | Tap              | Swipe       |
| ---------- | ------------------ | -------------- | ----------------- | --------------- | --------- | ------------ | ---------------- | ----------- |
| Home       | Settings / Library | — / Apps       | Read (or Library) | Read            | —         | —            | button, card     | —           |
| Library    | selection          | repeat         | open              | up; Home at top | —         | —            | row              | ↑↓ a screen |
| Book       | page               | chapter        | book menu         | book menu       | —         | —            | thirds: ← menu → | ←→ page     |
| Book menu  | selection          | repeat         | choose            | Continue        | —         | —            | row              | ↑↓ a screen |
| Settings   | selection          | repeat         | next value / open | Back / Apply    | —         | —            | row              | ↑↓ a screen |
| Go to      | selection          | repeat         | go                | book menu       | —         | —            | row              | ↑↓ a screen |
| Statistics | —                  | —              | book menu         | book menu       | —         | —            | book menu        | —           |
| Note       | page of the note   | —              | book              | book            | —         | —            | sheet: next page; above: book | page |
| Apps       | selection          | —              | open              | Home            | open      | —            | row              | —           |
| 2048       | tiles ↑↓           | —              | game menu         | back / leave    | game menu | tiles ←→     | arrows           | tiles       |
| Keyboard   | key ←→             | row ↑↓         | press             | back            | press     | key ←→       | key              | —           |
| Error      | leave              | —              | leave             | leave           | —         | —            | leave            | —           |

## What the map shows

These findings drive the [interface variants](/interface/):

1. **The seven buttons of the X3 and X4 work as three.** Confirm works only in apps, the
   keyboard, the network screens and the update; Left and Right only in 2048, the keyboard and
   the network screens. Books, the library, menus and settings select with Power (on the right
   edge of the X4, on the top of the X3), and Left and Right do not turn pages. The stock firmware
   of the same boards selects with Confirm and turns pages with Left and Right.
2. **Hidden commands.** Apps on three buttons is holding Down on the home screen; chapter jumps
   are holding Up or Down. No screen shows hints.
3. **Back means different things.** On the home screen it opens the book, in the book it opens
   the menu, in the menu it returns to the book; on service screens Power does what Back does and
   stops the service.
4. **Settings are a flat list of 22 to 26 rows** that mixes reading, display, clock, network,
   firmware and light. Values only step forward, wrapping: moving the time zone back by one hour
   takes 26 presses.
5. **Settings opened from a book include the device settings**, and Apply may lay the book out
   again for up to a minute. There is no quick font or light control in a book, apart from the
   two light rows of the book menu, which also only step up, wrapping.
6. **The book menu mixes actions, light, bookmarks and chapters** in one list; in a book with a
   hundred chapters the bookmarks and actions scroll away.
7. **Without touch, the X4 Pro also loses Back** (the key is part of the touch controller): from
   the root of the library there is no way home, since the root has no `..` row and there is no
   Back.
8. **Up or Down closes an error message**, so a stray press while reading it goes to the library.
9. **A tap gives no feedback before the next frame**: the selected row shows only on the new
   frame, and long work (opening a book) starts at once.
10. **Turning the page does not remap the buttons**: in landscape, Up on the left edge ends up at
    the top or the bottom.
11. **Long work cannot be interrupted**: laying a book out again, laying it out to the end for Go
    to, and a network scan all run to the end; input waits in the queue meanwhile.
12. **Repeat starts right after the hold threshold** (0.4 s, then every 0.15 s), with no separate
    delay before the first repeat.
13. **Holds are listed nowhere**: no hints and no help screen.
14. **The list row height** is the UI font's line height plus 6 px (`list.rs`, `ROW_PADDING`); it
    needs measuring on the scene and comparing with the touch targets in
    [references and design rules](/interface/research/#design-rules-from-m3-and-the-army-guides).

The check against the Xteink documents, Material Design 3 and the US Army guides is on
[references and design rules](/interface/research/).
