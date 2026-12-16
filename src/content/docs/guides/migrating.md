---
title: Switching from PapyriX
description: What Paperust takes over from PapyriX on its first start, a one-time import of the reading and power settings.
---

Paperust keeps its own data in `/.config/paperust/` and never writes to the PapyriX data folder
`/.papyrix/`. Both firmwares can therefore use one card without spoiling each other's data.

Paperust keeps no compatibility with PapyriX data. The one exception is a one-time import of the
PapyriX settings: on its first start, when the card has no `/.config/paperust/` folder yet and
has `/.papyrix/settings.bin` (versions 3 to 19), Paperust reads the settings it has an equivalent
for and writes them to its own `settings.txt`. Writing that file creates `/.config/paperust/`, so
the import never runs again; later changes to the PapyriX settings are not followed.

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
| Sleep screen        | Sleep screen     | every sleep screen other than the cover becomes `Text` |

A value out of range is read as the PapyriX default and mapped like any other value (font size
`Medium`, sleep screen `Text`, and so on). Every other setting starts at its Paperust default. The startup behaviour of PapyriX is not imported: Paperust has no such setting and always
returns to the book left open.

## Not imported

- The last book and the book PapyriX was restarting into.
- Recent books, reading statistics, reading positions and bookmarks.
- Wi-Fi networks: add them again on the [Wi-Fi screen](/guides/wifi-file-transfer/).
- Game saves (2048 and the others) and the clock settings.
- The interface language, themes and the indent level.
- Front light brightness and warmth: PapyriX keeps them in NVS, not on the card.
- Page caches and converted images: Paperust builds its own on the first opening.
