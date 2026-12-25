---
title: Installing
description: Install Paperust from the browser, with esptool or from the SD card, go back to PapyriX, and update from the card, over Wi-Fi or from the web UI.
---

There are four ways to install Paperust. The first three need neither Nix nor Docker:

| Way | You need | Checked on |
| --- | --- | --- |
| [From the browser](/install/) | Chrome or Edge on a computer, a USB cable | X4 Pro |
| [From the command line](#from-the-command-line) | `esptool`, a USB cable | X4 Pro |
| [From the SD card](#from-the-sd-card) | PapyriX on the reader, a card reader | nothing yet |
| [A build of your own](#a-build-of-your-own) | Nix, Docker, a USB cable | X4 Pro |

:::caution
Paperust is in early development and has run on the X4 Pro only. Keep your current firmware in the
other slot, and read [Going back to PapyriX](#going-back-to-papyrix) before any firmware update.
:::

## The two slots

Paperust keeps the partition table of PapyriX. The flash has two application slots: `app0` at
`0x10000` and `app1` at `0x650000`, each `0x640000` bytes. A small boot-slot selector (`otadata` at
`0xe000`) decides which one starts. So Paperust can go into one slot while your current firmware
stays in the other. The [web installer](/install/) shows what is in both and which one starts, and
lets you choose. The commands on this page write `app1` and leave `app0` alone.

If your current firmware runs from `app1`, for example because it once updated itself, turn the
commands round: write the image to `0x10000` with `otadata-app0.bin`, and go back with
`otadata-app1.bin`.

The X4 v2 Classic is not supported: it has the chip of the X4 Pro, and the image may damage it.

## Release images

The [releases](https://github.com/paperust/paperust/releases) hold an image for each chip:
`paperust-x4pro.bin` for the X4 Pro and `paperust-xteink-c3.bin` for the X3 and X4. The third file,
`paperust-release.txt`, is the signed list with the SHA-256 of each image that the
[update over Wi-Fi](#firmware-updates-over-wi-fi) reads.

:::danger
The `xteink-c3` image has never run on an X3 or X4. Use it only if you can recover the board
over USB.
:::

## From the command line

`esptool` is Espressif's own flashing tool, a Python program. With
[uv](https://docs.astral.sh/uv/) there is nothing to install: `uvx esptool` fetches and runs it.
Without uv, `pipx run esptool` or `pip install esptool` do as well.

The cable must carry data, and nothing else may hold the port. Some Xteink readers have USB flashing
locked; on those only the [SD card](#from-the-sd-card) works.

1. Save the whole flash first (16 MB; the file holds your Wi-Fi passwords, keep it to yourself):

   ```sh
   uvx esptool read-flash 0 0x1000000 xteink-backup.bin
   ```

2. Download the image for your reader and the boot-slot selectors:

   ```sh
   curl -LO https://github.com/paperust/paperust/releases/latest/download/paperust-x4pro.bin
   curl -LO https://paperust.com/install/otadata-app1.bin
   curl -LO https://paperust.com/install/otadata-app0.bin
   ```

   For the X3 and X4 take `paperust-xteink-c3.bin` instead, here and below. In PowerShell on Windows
   write `curl.exe` instead of `curl`.

3. Write the image to `app1` and select it:

   ```sh
   uvx esptool write-flash 0x650000 paperust-x4pro.bin 0xe000 otadata-app1.bin
   ```

The reader restarts into Paperust. To start the firmware in `app0` again:

```sh
uvx esptool write-flash 0xe000 otadata-app0.bin
```

`esptool` finds the port by itself. If you have more than one serial device, name it:
`uvx esptool --port /dev/cu.usbmodem101 …` (`/dev/ttyACM0` on Linux, `COM3` on Windows).

### Restoring a backup

A backup from `esptool` or from the [web installer](/install/) goes back whole, with both firmwares,
the settings in the flash and the slot that started:

```sh
uvx esptool write-flash 0 xteink-backup.bin
```

Write a backup only to the reader it came from.

## From the SD card

For readers with USB flashing locked, or without a computer that can run the other ways. A Paperust
image carries the PapyriX board tag (`PAPYRIX-BOARD-V1:x4pro;` on the X4 Pro) for this one purpose:
the updater of [PapyriX](https://github.com/bigbag/papyrix-reader) checks it, and then accepts the
image.

1. Download the image for your reader from the [releases](https://github.com/paperust/paperust/releases/latest).
2. Copy it to the root of the card as `/firmware.bin`.
3. Start the firmware update in the settings of PapyriX.

The updater writes the slot that is not running, so PapyriX stays in its own. This way has not been
checked on a device yet, and other firmwares have not been tried.

## A build of your own

This needs [Nix](https://nixos.org) with flakes, Docker and a clone of
`github.com/paperust/paperust`; see [Building](/developers/building/). Nothing is installed
system-wide.

```sh
nix develop -c just fw x4pro          # build: out/fw/paperust-x4pro.bin
nix develop -c just flash-app1 x4pro  # write it to app1 (0x650000) and select app1
nix develop -c just monitor           # USB log
```

`just fw` builds in Docker (`espressif/idf-rust`, pinned by digest). The first build takes
several minutes; later builds reuse caches kept in named Docker volumes. `just flash-app1` runs
`esptool` from the Nix shell as above, and `just boot-app0` selects `app0` again. If the port is not
found, set it: `PAPERUST_PORT=/dev/cu.usbmodem101`. To see which slot boots next:

```sh
nix develop -c just slot
```

`flash-app1` is written for the ESP32-S3. An image for the X3 and X4 (`just fw xteink-c3`) goes to the
reader with the commands of [From the command line](#from-the-command-line).

## Going back to PapyriX

While PapyriX is still in one of the slots, going back is a matter of selecting it: **Start app0**
in the [web installer](/install/), or with `esptool`:

```sh
curl -LO https://paperust.com/install/otadata-app0.bin
uvx esptool write-flash 0xe000 otadata-app0.bin
```

:::caution[A firmware update always writes the other slot]
An update started from Paperust running in `app1` (from the settings or `/force_update.bin`)
overwrites PapyriX in `app0`. A failed write that got past the first sector also leaves `app0`
erased. After that, selecting `app0` is no longer a way back. The [web installer](/install/) shows
what each slot holds.
:::

If `app0` no longer holds PapyriX, install a PapyriX release image again. Release files are
`papyrix-x4pro.bin` for the X4 Pro and `papyrix-xteink-c3.bin` for the X3 and X4, on the
[PapyriX releases](https://github.com/bigbag/papyrix-reader/releases). Either:

- copy it to the card as `/firmware.bin` and run **Settings → Device → Firmware update** in Paperust (the
  settings screen is the one path that takes an unsigned PapyriX image; the web upload and
  `/force_update.bin` refuse it), or
- write it to `app0` over USB and select `app0`:

  ```sh
  uvx esptool write-flash 0x10000 papyrix-x4pro.bin 0xe000 otadata-app0.bin
  ```

Check the SHA-256 of a downloaded release against its `manifest.json` before you write it.

## Firmware updates from the SD card

Paperust updates itself from a file in the root of the card, like PapyriX. There are two ways.

**From the settings.** Put the image on the card as `/firmware.bin`, then open
**Settings → Device → Firmware update**. The screen warns not to power off or remove the card and says
whether `/firmware.bin` was found.

1. Press **Power** to start. Up or Down goes back.
2. The progress bar moves while the image is written. The screen cannot be left during the write,
   and the write cannot be cancelled.
3. On success the screen shows `Update complete! Restarting...` and the device restarts after 2 s
   into the other slot.
4. On failure it shows `Update failed`, `Wrong firmware` if the image is for another chip or
   board, `Firmware is not signed` or `Firmware signature is not valid` (see
   [Signatures](#signatures)). Any button returns. The boot slot does not change.

`/firmware.bin` stays on the card after the update, as in PapyriX. Delete it from a computer or
the web UI.

**At startup.** If `/force_update.bin` is on the card, Paperust checks it before the book opens,
shows `Firmware update in progress` / `Do not power off`, writes it without a progress bar and
deletes the file whatever the outcome. On success it restarts after 2 s; on failure it starts as
usual. If the file cannot be deleted (a write-protected card, for example), the device does not
restart, so the update does not repeat at every start: it shows a message for 5 s that the file
must be deleted on a computer, and then starts as it was.

### Image checks

Before anything is erased, the whole image is read and checked: file size (at least 64 KB, at
most the slot size `0x640000`), the magic byte, the chip ID (ESP32-S3 or ESP32-C3), the segments,
the checksum, the SHA-256, the board and the signature. Then the image is read a second time and written,
and the same checks run on exactly the bytes being written. A broken file therefore never erases
the other slot.

How the board is checked depends on the image:

- **A Paperust image** names it in its descriptor, the standard ESP-IDF `esp_app_desc_t` at the
  start of the image: `project_name` is `paperust-x4pro` or `paperust-xteink_c3` (one image for
  the X3 and X4), and `version` is the firmware version. A Paperust image for another board is
  refused, even if it carries the board tag of this one. The [remote image](/guides/remote/)
  (`paperust-<board>-remote.bin`) has the same name and tag, and the version
  `<version>+remote`: the normal image installs it and it installs the normal image, as any
  update. There is no version comparison, so neither way is refused as a downgrade.
- **Any other image**, such as a PapyriX release, is checked as PapyriX checks it, so that you
  can go back to PapyriX from the card: the board tag `PAPYRIX-BOARD-V1:<board>;`, when present,
  must name this board. An unsigned one must carry it (PapyriX releases since October 2026 do).

A tag for another board, or two tags, refuse any image.

### Signatures

Every Paperust image must carry an Ed25519 signature by a key the running firmware trusts. The
signature is kept inside the image, in reserved bytes of its descriptor, so a signed image has
the size and layout the PapyriX updater expects and installs from PapyriX as before. Official
releases are signed with the release key, which never leaves its owner; a build of your own
(`just fw`) is signed with the development key, which only builds of your own trust.

- An unsigned Paperust image is refused with `Firmware is not signed`, and one signed with an
  unknown key or changed after signing with `Firmware signature is not valid`, on every path:
  the settings, `/force_update.bin`, the web upload and the remote image.
- Any other image is checked against its signature if it has one. A PapyriX release has none:
  only **Settings → Device → Firmware update**, which you start on the device, takes it, if it carries the
  board tag, so that going back to PapyriX from the card stays possible. After the checks the
  screen says `Not signed and not Paperust`: hold Power for 3 seconds to install it anyway, or
  press any other button to go back. The remote image never takes it.
- A refused or interrupted update erases the start of the spare slot, so a half-written image
  can never be started from it.

## Firmware updates over Wi-Fi

**Settings → Device → Update over Wi-Fi** looks for a newer release and installs it.

:::note
An update started from the release 0.1.0 can restart the X4 Pro in the middle of the writing. The
firmware you had starts again: try the update once more.
:::

1. Choose **Join Network** and a network, as for [file transfer](/guides/wifi-file-transfer/).
2. The screen shows the new version, its size and the installed version, or `No newer version
   found`.
3. Press **Power** to download it. Back leaves at any time before the installation.
4. The image is then checked and written like one from the card, with the same screen, and the
   device restarts. The downloaded file is deleted.

The reader looks for a release only when you open this screen. It sends nothing about itself.

The X4 Pro reads the releases on GitHub over HTTPS, and a mirror if GitHub does not answer. The
X3 and X4 have no memory for HTTPS and read the mirror over plain HTTP. The list of a release
is signed, with the size and the SHA-256 of each image in it, so nobody between you and the server can
change an image or offer an older version; they could only keep a new one from you.

## Firmware updates from the web

Start the web server ([Wi-Fi and file transfer](/guides/wifi-file-transfer/)), open
`http://<ip>/` (or `http://paperust.local/`) and use the **Firmware** tab to upload a `.bin`
file. The reader checks the image as an update would, signature included, as soon as the upload
ends: an image it would not install is deleted and the page shows why (`Firmware is not
signed`, `Firmware signature is not valid`, `Firmware is for another board`...), and an earlier
`/firmware.bin` stays. A good image is stored as `/firmware.bin`. Then run **Settings → Device → Firmware
update** on the device. An unsigned PapyriX image cannot be uploaded: copy it to the card.

## Rollback

Rollback is enabled in the bootloader of PapyriX on these devices and in the Paperust
application config. A Paperust image installed by either updater or by the
[web installer](/install/) starts in a "pending" state and must confirm itself (one written with
`esptool` as above does not, and starts whatever happens):

- Paperust confirms the running image 30 seconds after its first screen is shown. If it goes
  to sleep or starts another update before that, it confirms just before, once its first screen
  is shown.
- If the new image crashes or restarts before it is confirmed (before its first screen, or
  within those 30 seconds), or the power is cut then, the bootloader returns to the previous
  slot on the next start.
- While an image is unconfirmed, ESP-IDF refuses to start another update, so a
  `/force_update.bin` waits for the next start.

On an X4 Pro the confirmation, the return to the previous slot after an early restart, and the
updates from the card and over Wi-Fi have been checked. `/force_update.bin` has not.
