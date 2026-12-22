---
title: Hyphenation patterns
description: Hyphenating books in Polish, Dutch, Portuguese and other languages with pattern files on the card.
---

Paperust has built-in hyphenation patterns for English, French, German, Russian, Spanish,
Italian and Ukrainian. A book in another language is hyphenated with a pattern file on the card,
if you put one there; without one it breaks lines only at the hyphens in its text.

:::note
Pattern files work in the simulator and pass their tests, but are not yet checked on a device.
:::

## Installing a pattern file

1. Take the file of the language from the `patterns` folder of
   [paperust-hyphen](https://github.com/paperust/paperust-hyphen/tree/main/patterns), or make one
   (see [Other languages](#other-languages) below).
2. Copy it to the card, with a card reader, as `/.config/paperust/hyphen/<language>.hyph`. For
   example: `/.config/paperust/hyphen/pl.hyph`. The web file manager does not show the hidden
   `.config` folder, so it cannot put the file there.
3. Open the book. Books in that language that were laid out before are laid out again, once,
   and keep their reading place. The first `.hyph` file put in the folder also lays out again,
   once, every book whose pages were made before Paperust read pattern files, whatever its
   language: those pages do not say which files they were made with.

Hyphenation must be on (**Settings → Reading → Hyphenation**). Nothing else needs to be set: the book's own
language picks the file.

| File      | Language   | Licence of the patterns |
| --------- | ---------- | ----------------------- |
| `da.hyph` | Danish     | LPPL or MIT             |
| `et.hyph` | Estonian   | MIT or LPPL             |
| `lt.hyph` | Lithuanian | MIT                     |
| `nl.hyph` | Dutch      | MIT                     |
| `pl.hyph` | Polish     | MIT                     |
| `pt.hyph` | Portuguese | BSD-3-Clause            |
| `sl.hyph` | Slovenian  | LPPL or MIT             |

## Which file a book takes

- The language comes from the book: the `dc:language` of an EPUB book, the `lang` of an FB2 book.
  Plain text and Markdown are detected as English, Russian or Ukrainian only, so they never take
  a file.
- Built-in patterns come first: a file for a built-in language is never used.
- Regional and three-letter tags are reduced to the language: `pt-BR` takes `pt.hyph`, `pol`
  takes `pl.hyph`. Norwegian `nb`, `nn` and `no` take each other's files when their own is
  missing.
- The name of the file must match the language written inside it, so a renamed file is not used.
- Only a language of 2 to 8 letters names a file: a book whose language tag is anything else
  takes none.

A file that is missing, damaged, too large or of another language is not used: the book is
laid out without hyphenation and the log says why. Nothing else happens. Once the file is
replaced, the book is laid out again with it.

## Size and memory

A file is read whole into memory while it is used. The X3 and X4 read files of up to 32 KiB:
Polish, Czech, Estonian and the smaller files of the table, not Dutch (64 KiB). They keep one
file at a time, release it when the book closes, and read it only when enough memory is free
beside it for the rest of the layout. If the reader restarts while a file is being loaded (the
memory ran out), the file is not loaded again until it is replaced, so the book opens without
hyphenation instead of failing again. The X4 Pro reads files of up to 1 MiB and keeps the last
two it used. The files in the table are 1 KiB (Portuguese) to 64 KiB (Dutch).

A file of the same size and time counts as the same file; a file replaced through the web file
manager while its book is open on the X4 Pro is picked up when the file transfer screen is left.

## Other languages

The converter `hyph-convert` in paperust-hyphen turns the TeX patterns of
[hyph-utf8](https://github.com/hyphenation/tex-hyphen) (`hyph-<language>.tex`, or the
`.pat.txt` and `.hyp.txt` files) into a pattern file. In a checkout of paperust-hyphen:

```sh
cargo run --release -p paperust-hyphen-convert -- hyph-cs.tex -o cs.hyph
cargo run --release -p paperust-hyphen-convert -- --tag cs --left 2 --right 3 \
  hyph-cs.pat.txt hyph-cs.hyp.txt -o cs.hyph
```

It takes the language tag and the minimum letters before and after a break from the file, or
from `--tag`, `--left` and `--right`. Patterns of Czech, Slovak, Hungarian, Latvian, Catalan,
Croatian, Swedish, Turkish, Norwegian, Finnish and Romanian convert and break words as TeX does,
but their licences (GPL, LGPL or MPL, LPPL only, a notice that must travel with them, or no
clear licence) keep them out of the files Paperust ships. Convert them for your own use.
