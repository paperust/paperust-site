---
title: Settings reference
description: Every setting of Paperust with its values, its default and its key in settings.txt.
---

The settings open from the home screen (**Up**, or tap **Settings**) and from the book menu
(**Settings**). They are shared by all books and come in five groups: **Reading**, **Display**,
**Clock & time**, **Device** and **Network**, each with a summary of its main values. From the book
menu the reading group opens at once; its last row, `All settings`, leads to the groups.

- **Up / Down** move the selection. **Confirm** on the X3 and X4, **Power** or a tap chooses a row:
  - a setting of two values, except the language, switches in place;
  - any other setting opens the list of its values, on the value in use, which has a check mark;
    the lists of the font size, line spacing, margins and first-line indent show a sample
    paragraph;
  - brightness and warmth open a stepper: `−`, `+`, a bar to tap and `Done`;
  - a row with `›` opens a screen of its own.
- **Left / Right** on the X3 and X4 change the value of the selected row in place, without
  wrapping. In a list they move a page at a time; so do holding Up or Down and a swipe.
- **Back** closes a list or a stepper without a change (from the time zones it goes to their regions
  first), then goes from a group to the groups, then leaves the settings. From the reading group
  opened from a book it leaves at once. A tap outside a list closes it as well.
- Changes apply when you leave the settings. The first row of the groups, `Back`, becomes `Apply and
  return` after any change (`Apply and return to the book` from a book). A value changed back to
  the original is not a change. Holding Power puts the device to sleep and drops changes that were
  not applied.
- The screen is drawn in the language being chosen, so a change of language shows at once.

![The groups of the settings with the default values](/screens/settings.png)
![The list of time zones over the clock settings](/screens/settings-time-zone.png)

The values below are those shown with the English interface. Settings are stored in
`/.config/paperust/settings.txt` as `key=value` lines, values under their English names, after a
first line `v=2` with the version of the format; unknown keys and values are ignored and keep the
default. A file with a newer version is read as version 2, and saving the settings writes it as
version 2, without the keys this version does not know. A file of version 1 is read once with its
`utc_offset` as the fixed [time zone](/guides/clock/#time-zone) of the same offset. On the first start, the settings of PapyriX
that have an equivalent are imported once, with its Wi-Fi networks: see [Switching from PapyriX](/guides/migrating/).

## Reading

Rows in screen order.

| Setting             | Values                                                   | Default   | Key and stored values |
| ------------------- | -------------------------------------------------------- | --------- | --------------------- |
| Font size           | Extra small, Small, Medium, Large                        | Small     | `font_size`           |
| Font                | Built-in, then the font families on the card in alphabetical order ([upload them over Wi-Fi](/guides/wifi-file-transfer/#fonts)) | Built-in | `reader_font_xsmall`, `reader_font_small`, `reader_font_medium`, `reader_font_large`: family name; absent for Built-in |
| Line spacing        | Tight, Normal, Wide                                      | Normal    | `line_spacing`        |
| Page margins        | Narrow, Normal, Wide: side margins of 4, 8 and 16 pixels | Normal    | `margins`             |
| First-line indent   | None, Small, Normal, Large                               | None      | `indent`              |
| Alignment           | Justified, Left                                          | Justified | `alignment`           |
| Hyphenation         | On, Off                                                  | On        | `hyphenation`         |
| Text smoothing      | Off, On: gray edges on the letters of a book page        | Off       | `text_smoothing`      |
| Reading orientation | Portrait, Landscape CW, Inverted, Landscape CCW          | Portrait  | `orientation`         |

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

Reading orientation turns only the book page; lists, menus and messages stay in portrait. The
buttons are not remapped.

Line spacing scales the line height of the font by 0.9, 1.0 or 1.15. Page margins change only the
left and right margins; the top and bottom ones stay.

## Display

| Setting      | Values                                                 | Default | Key and stored values            |
| ------------ | ------------------------------------------------------ | ------- | -------------------------------- |
| Theme        | Light, Dark                                            | Light   | `theme`                          |
| Language     | English, Русский                                       | English | `language`: `English`, `Russian` |
| Sleep screen | Cover, Text, Custom image                              | Cover   | `sleep_screen`                   |
| Brightness   | 0 % to 100 % in steps of 10 %                          | 0 %     | `light_brightness`: percent      |
| Warmth       | 0 % to 100 % in steps of 10 %                          | 50 %    | `light_warmth`: percent          |
| Light timer  | Off, 30 s, 1 min, 2 min, 5 min                         | Off     | `light_timer`                    |
| Smooth light | Off, On                                                | Off     | `smooth_light`: `Off`, `On`      |

The last four rows appear only on a board with a front light, the X4 Pro. See
[Front light](/guides/front-light/).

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

## Clock & time

| Setting          | Values                                                                                  | Default    | Key and stored values                                |
| ---------------- | --------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------- |
| Time zone        | the zones of the IANA database by region, and the fixed offsets UTC−12 to UTC+14        | UTC        | `time_zone`: the IANA name, such as `Europe/Berlin`  |
| Sync time        | opens [time sync](/guides/clock/#time-sync)                                             | —          | —                                                    |
| Clock            | 24-hour, 12-hour                                                                        | 24-hour    | `clock`: `24h`, `12h`                                |
| Date format      | YYYY/MM/DD, DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY                                          | YYYY/MM/DD | `date_format`                                        |
| Clock on battery | Off, Power saving                                                                       | Off        | `clock_on_battery`: `Normal`, `Power saving`         |

See [Clock and time sync](/guides/clock/).

## Device

| Setting         | Values                                                                             | Default  | Key and stored values   |
| --------------- | ---------------------------------------------------------------------------------- | -------- | ----------------------- |
| Auto sleep      | 5 min, 10 min, 15 min, 30 min, Never (see [Auto-sleep](/guides/auto-sleep/))       | 10 min   | `auto_sleep`            |
| Books folder    | `/` (the whole card), then the folders at its root in alphabetical order           | `/books` | `books_folder`: `/path` |
| Update over Wi-Fi | looks for a [newer release](/guides/installing/#firmware-updates-over-wi-fi)       | —        | —                       |
| Firmware update | opens the [firmware update](/guides/installing/#firmware-updates-from-the-sd-card) screen | —  | —                       |

- **Books folder** is where the library starts and where Calibre puts books. If the folder is not
  on the card, the library is the whole card. Hidden folders are not offered; a
  folder in use that is not at the root of the card, or not on it, is the last of the list. The path is up to
  255 bytes of plain, visible names. Changing it does not lay the book out again.

## Network

| Row              | Values                                                                                           | Default | Key                     |
| ---------------- | ------------------------------------------------------------------------------------------------ | ------- | ----------------------- |
| Wi-Fi networks   | opens the [saved networks](/guides/wifi-file-transfer/#saved-networks); shows how many are saved | —       | stored in `wifi.txt`    |
| Calibre password | opens the [Calibre password](/guides/calibre/#password) screen; shows `Set` or `None`            | None    | stored in `calibre.txt` |

## Which changes lay the book out again

Applying a change of font size, alignment, line spacing, first-line indent, hyphenation, page
margins or font family lays the open book out again (the screen says `Applying settings`), and
the book reopens at the same place: the same chapter and the same fraction of it. So does a
change of orientation between portrait and landscape. Text smoothing, language, a turn by 180°
and the books folder apply without a new layout.

## Example `settings.txt`

The defaults, as Paperust writes them:

```ini
v=2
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
time_zone=Etc/UTC
light_brightness=0
light_warmth=50
light_timer=Off
smooth_light=Off
```
