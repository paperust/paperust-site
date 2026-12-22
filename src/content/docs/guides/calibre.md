---
title: Calibre wireless device
description: Send books from Calibre to the reader over Wi-Fi, with an optional password, into the books folder.
---

Paperust acts as a Calibre wireless device: Calibre on your computer sends books to the reader,
lists them and can delete them.

:::note
The Calibre connection passes its tests against a simulated Calibre, but is not yet checked with
the real Calibre or on a device.
:::

## Before you start

- [Calibre](https://calibre-ebook.com) on a computer.
- The reader and the computer on the **same Wi-Fi network**. The reader has no hotspot mode for
  Calibre: it looks for Calibre on the network it joined.
- Optional: a password (see [Password](#password)).

## Connect

1. In Calibre, click **Connect/share** and start the wireless device connection.
2. On the reader, open **Apps → Calibre Sync**. Choose **Recent** to use a saved network or
   **Join Network** to pick one (see [Wi-Fi and file transfer](/guides/wifi-file-transfer/)). A
   password typed for a new network is saved without asking.
3. The screen shows `Waiting for Calibre...`, the network and the address, and the hint
   `In Calibre: Connect/share > Wireless device`.
4. Once connected it shows `Connected to Calibre` and the library name.

The reader looks for Calibre with UDP broadcasts. If Calibre does not answer within 12 s, the
screen says `Calibre not found`; press **Power** (or tap) to try again.

## Send books

In Calibre, send books to the device as usual. While a book arrives the screen shows its title, a
progress bar and `X / Y KB`; after that, `Books received: N`.

The reader calls itself `Paperust` and accepts the formats it can read: epub, fb2, fbz, txt, md,
html and htm.

### Where books go

Books are written into the **books folder** from the settings, `/books` by default (see
[Settings](/guides/settings/#device)); PapyriX wrote them to `/Calibre`. If the folder did
not exist and Calibre creates it, the library starts there.

Each book is written to a temporary file first and moved into place only when complete. If a
re-send of a book is interrupted, the previous copy stays intact.

Calibre can only write plain, visible paths below the card root (no `..`, no hidden names, no
`\` or `:`), never into `/.config/paperust`, and it can delete only book files inside the books
folder. Deleted books also leave the Recent list.

## Password

Calibre can protect its wireless connection with a password. To use one on the reader, open
**Settings → Network → Calibre password**: `Set` (or `Change`) types it on the keyboard, `Clear` removes it.
The settings row shows whether a password is set. The password is up to 64 bytes.

It is stored in `/.config/paperust/calibre.txt`, base64-encoded (hidden from a casual look, not
encrypted), and it never goes to the log. It is sent to Calibre as `hex(sha1(password +
challenge))`, as Calibre expects.

With a wrong password Calibre closes the connection and the screen says
`Wrong password: change it in Settings`. Press **Power** to try again.

PapyriX has no working Calibre password: its C code sent it in plain text, and it never read the
password file it declares.

## Device identity

The reader keeps a stable device uuid in `/.config/paperust/calibre-device.txt`, so Calibre sees
the same device every time. PapyriX made a new uuid per session.

## End of a session

- **Back** stops the session in any state; Power also stops it while it runs.
- `Disconnected. Restart?` after Calibre disconnects; press Power to start over.
- `Connection to Calibre failed` after a network error, `Could not save the book` after a card
  error.
- A timeout in the middle of a message, or 5 minutes without any message from Calibre, ends the
  session.
- `Wi-Fi connection lost` while the network is gone; Calibre is searched for again when it
  returns.
