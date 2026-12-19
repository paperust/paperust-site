---
title: Settings reference
description: Every setting of Paperust with its values, its default and its key in settings.txt.
---

The settings screen opens from the home screen (**Up**, or tap **Settings**) and from the book
menu (**Settings**). Its title is `Reading settings`. Settings are shared by all books.

- **Up / Down** move the selection; **Power** or a tap switches the row to its next value,
  wrapping around, or opens the screen behind the row.
- The first row is `Back`. After any change it becomes `Apply and return` (from the home screen)
  or `Apply and return to the book` (from a book). A value changed back to the original is not a
  change.
- **Back** acts like the first row. Holding Power puts the device to sleep and drops changes that
  were not applied.
- The screen is drawn in the language being chosen, so a change of language shows at once.

![The settings screen with the default values](/screens/settings.png)

The values below are those shown with the English interface. Settings are stored in
`/.config/paperust/settings.txt` as `key=value` lines, values under their English names, after a
first line `v=1` with the version of the format; unknown keys and values are ignored and keep the
default. A file with a newer version is read as version 1, and saving the settings writes it as
version 1, without the keys this version does not know. On the first start, the settings of PapyriX
that have an equivalent are imported once, with its Wi-Fi networks: see [Switching from PapyriX](/guides/migrating/).

## Reading

Rows in screen order.

| Setting             | Values                                                   | Default   | Key and stored values |
| ------------------- | -------------------------------------------------------- | --------- | --------------------- |
| Font size           | Extra small, Small, Medium, Large                        | Small     | `font_size`           |
| Alignment           | Justified, Left                                          | Justified | `alignment`           |
| Line spacing        | Tight, Normal, Wide                                      | Normal    | `line_spacing`        |
| First-line indent   | None, Small, Normal, Large                               | None      | `indent`              |
| Hyphenation         | On, Off                                                  | On        | `hyphenation`         |
| Page margins        | Narrow, Normal, Wide: side margins of 4, 8 and 16 pixels | Normal    | `margins`             |
| Text smoothing      | Off, On: gray edges on the letters of a book page        | Off       | `text_smoothing`      |
| Reading orientation | Portrait, Landscape CW, Inverted, Landscape CCW          | Portrait  | `orientation`         |

Reading orientation turns only the book page; lists, menus and messages stay in portrait. The
buttons are not remapped.

Line spacing scales the line height of the font by 0.9, 1.0 or 1.15. Page margins change only the
left and right margins; the top and bottom ones stay.

## Interface and sleep

| Setting          | Values                                         | Default    | Key and stored values                        |
| ---------------- | ---------------------------------------------- | ---------- | -------------------------------------------- |
| Language         | English, Русский                               | English    | `language`: `English`, `Russian`             |
| Sleep screen     | Cover, Text, Custom image                      | Cover      | `sleep_screen`                               |
| Clock            | 24-hour, 12-hour                               | 24-hour    | `clock`: `24h`, `12h`                        |
| Date format      | YYYY/MM/DD, DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY | YYYY/MM/DD | `date_format`                                |
| Auto sleep       | 5 min, 10 min, 15 min, 30 min, Never           | 10 min     | `auto_sleep`                                 |
| Clock on battery | Off, Power saving                              | Off        | `clock_on_battery`: `Normal`, `Power saving` |
| Theme            | Light, Dark                                    | Light      | `theme`                                      |

- **Sleep screen: Cover** shows the cover of the open book, or of the home screen's book, fitted
  to the screen. Without a cover, and with **Text**, the screen says `Sleeping` and
  `Hold Power to wake`.
- **Sleep screen: Custom image** shows the picture uploaded on the web file manager's
  [Sleep tab](/guides/wifi-file-transfer/#sleep-image), fitted to the screen in black and white.
  The reader converts it for its screen at a sleep, which takes a few seconds longer; later
  sleeps show it at once. It does not convert at the sleep that ends a file transfer (the Wi-Fi
  memory is not back yet), nor on the X3 and X4 when too little memory is free: that sleep
  shows **Cover**, and a later one converts. Without a picture, or with one the reader cannot
  read (it does not try that picture again), the sleep screen is the one of **Cover**.
- **Theme: Dark** shows every screen white on black: lists, menus and book pages, pictures in
  books too. The change shows at once, with a full refresh. Smoothed text is shown without its
  gray edges in the dark theme, and the sleep screen and the clock asleep keep their colours.
- **Clock**, **Date format** and **Clock on battery**: see [Clock and time sync](/guides/clock/).
- **Auto sleep**: see [Auto-sleep](/guides/auto-sleep/).

## Books and fonts

| Setting      | Values                                                                                                                           | Default  | Key and stored values                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------- |
| Font         | Built-in, then the font families on the card in alphabetical order ([upload them over Wi-Fi](/guides/wifi-file-transfer/#fonts)) | Built-in | `reader_font_xsmall`, `reader_font_small`, `reader_font_medium`, `reader_font_large`: family name; absent for Built-in |
| Books folder | the folders at the root of the card in alphabetical order, then `/` (the whole card)                                             | `/books` | `books_folder`: `/path`                                                                                                |

- **Font** shows and changes the family of the current font size: each of the four sizes has its
  own. A family is a folder `/.config/paperust/fonts/<name>/` holding `regular.epdfont` and,
  optionally, `bold.epdfont`; italic is taken from regular. Upload families on the Fonts tab of
  the [web file manager](/guides/wifi-file-transfer/#fonts), or copy them to the card. The list
  is read each time the settings screen opens. Font files are `.epdfont` version 1 or 2 (the
  converter of [paperust-fonts](https://github.com/paperust/paperust-fonts) turns version 1
  into version 2). A family that fails to load (a broken file) is silently replaced by the
  built-in font; so is one whose file stops reading while a book is open (the card removed):
  the book is laid out again with the built-in font, and the family is offered again when the
  settings screen opens.
- **Books folder** is where the library starts and where Calibre puts books. If the folder is not
  on the card, the library is the whole card. Hidden folders are not offered. The path is up to
  255 bytes of plain, visible names. Changing it does not lay the book out again.

## Clock, network and system

| Row              | Values                                                                                           | Default | Key                                |
| ---------------- | ------------------------------------------------------------------------------------------------ | ------- | ---------------------------------- |
| Time zone        | UTC−12 … UTC+14, one hour east per press, wrapping                                               | UTC     | `utc_offset`: hours, `-12` to `14` |
| Sync time        | opens [time sync](/guides/clock/#time-sync)                                                      | —       | —                                  |
| Wi-Fi networks   | opens the [saved networks](/guides/wifi-file-transfer/#saved-networks); shows how many are saved | —       | stored in `wifi.txt`               |
| Calibre password | opens the [Calibre password](/guides/calibre/#password) screen; shows `Set` or `None`            | None    | stored in `calibre.txt`            |
| Firmware update  | opens the [firmware update](/guides/installing/#firmware-updates-from-the-sd-card) screen        | —       | —                                  |

## Front light (X4 Pro only)

| Setting      | Values                                                 | Default | Key and stored values       |
| ------------ | ------------------------------------------------------ | ------- | --------------------------- |
| Brightness   | 0 % to 100 %, +10 % per press, after 100 % back to 0 % | 0 %     | `light_brightness`: percent |
| Warmth       | 0 % to 100 %, +10 % per press, after 100 % back to 0 % | 50 %    | `light_warmth`: percent     |
| Light timer  | Off, 30 s, 1 min, 2 min, 5 min                         | Off     | `light_timer`               |
| Smooth light | Off, On                                                | Off     | `smooth_light`: `Off`, `On` |

These rows appear only on a board with a front light. See [Front light](/guides/front-light/).

## Which changes lay the book out again

Applying a change of font size, alignment, line spacing, first-line indent, hyphenation, page
margins or font family lays the open book out again (the screen says `Applying settings`), and
the book reopens at the same place: the same chapter and the same fraction of it. So does a
change of orientation between portrait and landscape. Text smoothing, language, a turn by 180°
and the books folder apply without a new layout.

## Example `settings.txt`

The defaults, as Paperust writes them:

```ini
v=1
font_size=Small
alignment=Justified
line_spacing=Normal
indent=None
hyphenation=On
margins=Normal
text_smoothing=Off
orientation=Portrait
language=English
sleep_screen=Cover
clock=24h
date_format=YYYY/MM/DD
auto_sleep=10 min
clock_on_battery=Normal
theme=Light
books_folder=/books
utc_offset=0
light_brightness=0
light_warmth=50
light_timer=Off
smooth_light=Off
```
