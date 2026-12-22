---
title: Wi-Fi and file transfer
description: Saved networks, joining a network, the Paperust hotspot, the web server with its QR code.
---

:::note
Wi-Fi and the web server work in the simulator and pass their tests, but are not yet checked on a
device.
:::

## Saved networks

**Settings → Network → Wi-Fi networks** lists the saved networks, up to eight, in the order the device
tries them. The number on the right of the settings row is how many are saved.

- **Add** asks for the network name, then the password. With eight networks saved the title says
  `Network limit reached`.
- **Power** on a network opens its actions: `Edit` (name and password), `Move up`, `Move down` and
  `Forget` (with a Yes / No question).
- Names must be 1 to 32 bytes and not already saved; otherwise the screen says
  `SSID: 1-32 characters` or `Already saved`, and the input stays.

Networks are stored in `/.config/paperust/wifi.txt`. Names and passwords are base64-encoded:
this hides them from a casual look, it is not encryption. Passwords never go to the log. On the
first start the networks saved by PapyriX (`/.papyrix/wifi.bin`) are imported once, and Paperust
asks whether to erase the PapyriX file: see [Switching from PapyriX](/guides/migrating/).

### On-screen keyboard

The keyboard is the 10 × 10 grid of PapyriX: a control row, lower case, upper case, digits and
symbols in one layout. Input is up to 64 bytes; passwords show as asterisks.

| Input          | Action                                                     |
| -------------- | ---------------------------------------------------------- |
| Up / Down      | previous / next key, wrapping to the neighbouring row      |
| Hold Up / Down | row above / below, repeating while held                    |
| Power          | press the key: `Confirm` moves on, `Backspace` erases      |
| Tap a key      | press it; the bottom bar has `Back`, `Select`, `<` and `>` |
| Back           | one step back                                              |

## Start file transfer

On the home screen open **Apps** (tap it, or hold **Down**) and choose **File transfer**. The list
of modes:

- **Recent** (only when networks are saved) tries the saved networks in order. The one that
  connects moves to the top of the list. If none connects, you return to the list.
- **Join Network** scans for networks (`Scanning...`). The list shows up to 16 networks, strongest
  first, with the signal in percent and `*` for a secured one; the last row, `Scan`, scans again.
  A saved network connects with its saved password, an open one without, and a secured one asks
  for the password on the keyboard (`Enter Password`). If a typed password works, the device asks
  `Save password for this network?`.
- **Create Hotspot** starts a WPA2 access point named `Paperust` on channel 1, for up to four
  clients. Its password is made the first time from the hardware random generator and kept in
  `/.config/paperust/hotspot.txt`, so a phone that joined once joins again; delete the file for
  a new password. The screen shows it. Join the hotspot from your phone or computer.

![The network modes: Join Network and Create Hotspot](/screens/network-mode.png)
![The scanned networks with the signal in percent](/screens/network-list.png)
![The on-screen keyboard asking for a password](/screens/keyboard.png)

A connection that does not succeed within 15 s fails with `Connection failed`; Power or Back
returns to the network list. Power or Back during a scan or a connection cancels it.

## The web server

Once connected, the screen shows **Web Server**, the address `http://<ip>/` in large type, the
network name, the **access code** and a QR code. In station mode the QR code holds the address
with the code after `#` (`http://<ip>/#code=<code>`), which the browser never sends: the page
signs in with it by itself, so a scan opens the web UI without typing. On the
hotspot it holds `WIFI:T:WPA;S:Paperust;P:<password>;;`, so a phone joins the hotspot first;
the network name and its password are then shown first as well.

Open the address in a browser on the same network; while the web server runs, on a network or
on the hotspot, the reader also answers as `http://paperust.local/` (Bonjour/mDNS, which macOS, iOS, Windows 10 and later,
Linux with Avahi and recent Android browsers resolve), or `paperust-2.local` if another device
already holds the name. The page asks for the access code shown on
the reader (in any case), posts it as a form to `/` and keeps it in a cookie for the rest of the
session. A code in the address (`/?code=`) is ignored. A new code is made
each time the web server screen is opened. The web UI is the one of PapyriX, titled Paperust. It
can:

- browse the card, create folders, rename files, delete files and folders;
- upload files (an upload goes to a temporary file and replaces the target only when complete);
- download files;
- upload, replace and delete reader fonts on the **Fonts** tab (see [Fonts](#fonts) below);
- upload, show and delete the picture of the sleep screen on the **Sleep** tab (see
  [Sleep image](#sleep-image) below);
- upload a signed firmware image as `/firmware.bin`; the reader checks it when the upload ends
  and refuses what it would not install
  (see [Installing](/guides/installing/#firmware-updates-from-the-web)).

The **Locale** tab still uploads a translation file, but the reader does not use it yet: its
English and Russian texts are built in. There is no Themes tab: the light or dark theme is a
setting on the reader ([Settings](/guides/settings/#interface-and-sleep)).

### Fonts

The **Fonts** tab lists the font families on the reader with the size of their regular and bold
faces: every family the reader offers in its settings, also those copied to the card by hand.
**Upload** asks for a family name, the face (Regular or Bold) and an `.epdfont` file; the file
goes to `/.config/paperust/fonts/<family>/regular.epdfont` or `bold.epdfont`, where the reader
reads it, replacing a face of the same family only when the upload is complete. A new family
starts with its regular face; its name is at most 31 bytes, without leading or trailing spaces,
a trailing dot, or the characters a file name cannot have. The reader offers at most 64
families, so a new one is refused when 64 exist. A font file is at most 4 MiB and must start
with the `.epdfont` header (version 1 or 2). The bold face or a whole family can be deleted; a family folder
that holds other files is kept.

A new family shows up in **Settings → Reading → Font** the next time the settings screen opens, without a
restart. New files of the family in use are read when the next book opens: while the web server
runs no book is open, so the reader holds no font file then.

### Sleep image

The **Sleep** tab shows the picture of the sleep screen, its format and size, and can delete
it. **Upload** takes any picture the browser can show: a PNG (not interlaced) or BMP file of at
most 512 KiB and 1056 × 1600 pixels is sent as it is; anything else, every JPEG and phone
photo included, is drawn as the browser shows it (turned upright), scaled to fit 1056 × 1600
and sent as a JPEG. The picture goes to
`/.config/paperust/sleep/image` and replaces the one before only when the upload is complete.
The reader takes only a file that starts as a JPEG, PNG or BMP, of at most 4 MiB.

Choose **Settings > Sleep screen > Custom image** on the reader. At a later sleep with Wi-Fi off
(not the one that ends the transfer) it converts the picture for its screen (black and white,
fitted to the screen of the board, centred on white) into `/.config/paperust/sleep/frame.bmp`,
and later sleeps show that frame at once; until then the sleep screen is the one of **Cover**.
`sleep/frame.src` records the picture's size and time, the screen it was made for and the
memory budget of the conversion, so a card moved to another board gets a new frame. A new
picture or its removal deletes both. A picture the reader cannot convert (damaged, or over the
board's budget: larger than 2048 × 3072 pixels on the X3 and X4) is not tried again on that
board and leaves the sleep screen of **Cover**: the cover of the last book, or `Sleeping`.

`GET /api/status` answers with the device status. Scripts send the code in an
`X-Paperust-Code` header, for example `curl -H "X-Paperust-Code: <code>" http://<ip>/api/status`.

Books deleted over the web leave the Recent list, and the last opened book is forgotten if it was
deleted.

Press **Back** or **Power** to stop the server. Leaving the screen, or sleep, stops Wi-Fi. If the
connection is lost the screen says `Server stopped`, and the server counts as running again when
the connection returns. After sleep the device wakes in the Apps list.

![The Web Server screen with a QR code of the address, the network name and the access code](/screens/web-server.png)

A frame from the simulator, which shows its own address, `127.0.0.1`; on the device it is the
address the reader got on the network.

## Security

- The hotspot uses WPA2 with the password shown on the screen.
- Every request but the page itself needs the access code shown on the screen: only someone who
  can see the reader gets in. The code is compared in constant time; after 10 wrong codes the
  server refuses every request until it starts again: when the web server screen is opened again
  (with a new code), or when the link returns after it was lost (with the same code).
  The connection is plain HTTP, so others on the same network can still overhear a transfer: use
  a trusted network and stop the server after the transfer.
- Requests must address the device by its IP (`Host`) and, when sent from a web page, come from
  the device's own pages (`Origin`). This blocks other web pages and DNS rebinding. Since the
  sign-in is a form post, a page of another site cannot count wrong codes until the server
  locks: its form carries its `Origin` and is refused first.
- File names are checked: UTF-8 only, no hidden names, no forbidden characters, no empty path
  components.
- One connection may take at most 30 s plus 1 s per 4 KiB transferred, and one read at most
  5 s, so a slow client cannot hold the server. Clients are served one at a time on a thread of
  their own: the interface keeps working during a transfer.
- A book open on the reader cannot be deleted, renamed or replaced from the page, nor can a
  folder that holds it: the page shows "The book is open on the reader".
