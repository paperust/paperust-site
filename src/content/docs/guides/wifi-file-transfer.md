---
title: Wi-Fi and file transfer
description: Saved networks, joining a network, the Paperust hotspot, the web server with its QR code.
---

:::note
Wi-Fi and the web server work in the simulator and pass their tests, but are not yet checked on a
device.
:::

## Saved networks

**Settings → Wi-Fi networks** lists the saved networks, up to eight, in the order the device
tries them. The number on the right of the settings row is how many are saved.

- **Add** asks for the network name, then the password. With eight networks saved the title says
  `Network limit reached`.
- **Power** on a network opens its actions: `Edit` (name and password), `Move up`, `Move down` and
  `Forget` (with a Yes / No question).
- Names must be 1 to 32 bytes and not already saved; otherwise the screen says
  `SSID: 1-32 characters` or `Already saved`, and the input stays.

Networks are stored in `/.config/paperust/wifi.txt`. Names and passwords are base64-encoded:
this hides them from a casual look, it is not encryption. Passwords never go to the log. At the
first start, networks saved by PapyriX are taken over from `/.papyrix/wifi.bin`.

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
- **Create Hotspot** starts an open access point named `Paperust` on channel 1, for up to four
  clients. Join it from your phone or computer.

![The network modes: Join Network and Create Hotspot](/screens/network-mode.png)
![The scanned networks with the signal in percent](/screens/network-list.png)
![The on-screen keyboard asking for a password](/screens/keyboard.png)

A connection that does not succeed within 15 s fails with `Connection failed`; Power or Back
returns to the network list. Power or Back during a scan or a connection cancels it.

## The web server

Once connected, the screen shows **Web Server**, the address `http://<ip>/` in large type, the
network name and a QR code. In station mode the QR code holds the address. On the hotspot it
holds `WIFI:S:Paperust;;`, so a phone joins the hotspot first; the network name is then shown
first as well.

Open the address in a browser on the same network. The web UI is the one of PapyriX, titled
Paperust. It can:

- browse the card, create folders, rename files, delete files and folders;
- upload files (an upload goes to a temporary file and replaces the target only when complete);
- download files;
- upload a firmware image as `/firmware.bin`
  (see [Installing](/guides/installing/#firmware-updates-from-the-web)) or a locale file.

`GET /api/status` answers with the device status.

Books deleted over the web leave the Recent list, and the last opened book is forgotten if it was
deleted.

Press **Back** or **Power** to stop the server. Leaving the screen, or sleep, stops Wi-Fi. If the
connection is lost the screen says `Server stopped`, and the server counts as running again when
the connection returns. After sleep the device wakes in the Apps list.

![The Web Server screen with a QR code of the address and the network name](/screens/web-server.png)

A frame from the simulator, which shows its own address, `127.0.0.1`; on the device it is the
address the reader got on the network.

## Security

- The hotspot is open and the web server has no password, as in PapyriX. Anyone who can reach the
  device can read and change the card. Use a trusted network and stop the server after the
  transfer. A hotspot password and an access code on the screen are in the backlog.
- Requests must address the device by its IP (`Host`) and, when sent from a web page, come from
  the device's own pages (`Origin`). This blocks other web pages and DNS rebinding.
- File names are checked: UTF-8 only, no hidden names, no forbidden characters, no empty path
  components.
- One connection may take at most 30 s plus 1 s per 4 KiB transferred, so a slow client cannot
  hold the reader. The interface waits while a client is served, as in PapyriX.
