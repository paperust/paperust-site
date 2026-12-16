---
title: Switching from PapyriX
description: What Paperust takes over from PapyriX on its first start, a one-time import of the reading and power settings and the saved Wi-Fi networks, and the question whether to erase what was read.
---

Paperust keeps its own data in `/.config/paperust/`. Both firmwares can therefore use one card
without spoiling each other's data.

Paperust keeps no compatibility with PapyriX data. The one exception is a one-time import of the
PapyriX settings and saved Wi-Fi networks: on its first start, when the card has no
`/.config/paperust/` folder yet, Paperust reads `/.papyrix/settings.bin` (versions 3 to 19) and
writes the settings it has an equivalent for to its own `settings.txt`, and reads
`/.papyrix/wifi.bin` and adds the networks to its own `wifi.txt`. These files are written to a
folder of their own, which becomes `/.config/paperust/` only when they are all on the card, so
the import never runs again; later changes in PapyriX are not followed. If the reader loses
power during the import, it imports again at the next start.

## Erasing what was imported

When something was imported, Paperust asks once, before anything else: **Imported from PapyriX —
Erase the imported PapyriX files from the card?** `No` is selected; Up and Down (or Left and
Right) move between `Yes` and `No`, Power or Confirm answers, and a tap on a button answers too.

- **Yes** erases the files that were imported, `/.papyrix/settings.bin` and
  the Wi-Fi file that was read, `/.papyrix/wifi.bin` with its backup `wifi.bin.bak` when there
  is one (it holds the same passwords), or only the backup when `wifi.bin` did not read; nothing
  else: the other PapyriX files and the `/.papyrix/` folder stay.
- **No**, or Back, leaves `/.papyrix/` as it is.

Either answer is final: the question is not asked again. If the reader is switched off before you
answer, it asks again at the next start. Until then the question is kept in
`/.config/paperust/papyrix-import.txt`. That erase, if you choose it, is the only write Paperust
ever makes to `/.papyrix/`. If you still use PapyriX in the other slot, answer `No`: PapyriX
would start without its settings and networks.

## Settings imported

| PapyriX setting     | Paperust setting | Notes                                                  |
| ------------------- | ---------------- | ------------------------------------------------------ |
| Font size           | Font size        | before version 8 the sizes started one lower           |
| Line spacing        | Line spacing     | the widest becomes `Wide`                              |
| Paragraph alignment | Alignment        | centre and right alignment become `Left`               |
| Hyphenation         | Hyphenation      |                                                        |
| Text anti-aliasing  | Text smoothing   |                                                        |
| Orientation         | Orientation      |                                                        |
| Auto sleep          | Auto sleep       |                                                        |
| Front light timer   | Light timer      |                                                        |
| Smooth front light  | Smooth light     |                                                        |
| Sleep screen        | Sleep screen     | custom becomes `Custom image`, others `Text`           |

The BMP files of the PapyriX `/sleep` folder are not used: with `Custom image` the reader shows
the cover until a picture is uploaded on the web file manager's
[Sleep tab](/guides/wifi-file-transfer/#sleep-image).

A value out of range is read as the PapyriX default and mapped like any other value (font size
`Medium`, sleep screen `Text`, and so on). Every other setting starts at its Paperust default. The startup behaviour of PapyriX is not imported: Paperust has no such setting and always
returns to the book left open.

## Wi-Fi networks imported

The networks of `wifi.bin` (or of `wifi.bin.bak`, when `wifi.bin` is missing or damaged) are
added after the networks Paperust already has, up to eight; a network Paperust already has keeps
its password and place. A damaged file imports no network. See
[Wi-Fi and file transfer](/guides/wifi-file-transfer/#saved-networks).

## Not imported

- The last book and the book PapyriX was restarting into.
- Recent books, reading statistics, reading positions and bookmarks.
- Game saves (2048 and the others) and the clock settings.
- The interface language, themes and the indent level.
- Front light brightness and warmth: PapyriX keeps them in NVS, not on the card.
- Page caches and converted images: Paperust builds its own on the first opening.
