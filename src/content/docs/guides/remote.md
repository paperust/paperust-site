---
title: Remote image
description: A separate firmware image that mirrors the reader to a browser and takes its buttons from there, or shows pictures a browser or a script sends.
---

The remote image is a separate build of the Paperust firmware. It serves a page and an HTTP API
on port 8080, and runs in one of two modes:

- **Remote mode**: the reader runs as usual. A browser sees the screen as it changes and can
  press the buttons, tap and swipe; a test script can do the same and read every frame. The X4
  Pro only.
- **Display mode**: no reader. The device is an e-ink display that shows the pictures a browser
  or a script sends. The X4 Pro and the X3 and X4.

The normal images contain none of it and open no port 8080. You install the remote image like
any firmware update, and leave it the same way.

:::caution
The remote image is not yet checked on a device. It is a tool for your own network or its own
hotspot: anyone who knows the access code can press the buttons of the reader.
:::

## Installing

There are no release images: build it yourself (see [Building](/developers/building/)).

```sh
nix develop -c just fw-remote x4pro       # out/fw/paperust-x4pro-remote.bin
nix develop -c just fw-remote xteink-c3   # out/fw/paperust-xteink-c3-remote.bin, display mode only
```

The remote image has the same descriptor name and board tag as the normal image of its board
and the version `<version>+remote`, so the updater of Paperust and the one of PapyriX accept it
as any image for the board. Install it as in [Installing](/guides/installing/): as
`/firmware.bin` through **Settings → Device → Firmware update**, as `/force_update.bin` at startup, or
over USB. The footer of the reader shows the version with `+remote`.

## The first start

The remote image first runs an update from `/force_update.bin` if there is one, then shows its
status screen with "No network yet" and brings up its network:

1. It scans and joins the first of your [saved networks](/guides/wifi-file-transfer/) that it
   hears, in their order, 15 s each.
2. If none joins, it opens the hotspot `Paperust` with the hotspot password kept on the card
   (made at the first use; without a card, a password for this start only, shown on the
   screen).
3. If neither comes up, it tries again every 5 seconds.

While it waits, the buttons work. In remote mode a button (or about twelve tries without a
network) starts the reader without the remote API, so you can read, or install another image
from the settings. In display mode a button shows the status screen with the reason, such as
"No network yet: no saved network joined".

It keeps that network for as long as it runs: a lost network is joined again every 5 seconds,
without falling back to the hotspot, and a new address from the router is followed. With
`hotspot=auto` it does not leave the hotspot for a saved network that comes into reach later:
a scan from the hotspot would disturb the devices on it. Restart it to try the saved networks
again. The status screen then shows the address
(`http://<ip>:8080/`), the network, the hotspot password on the hotspot, and the **access
code**. In remote mode it stays 5 seconds or until a button, then the reader starts; in display
mode it stays until the first picture.

The device also announces itself over mDNS as `paperust-x4pro-<4 hex digits>.local` (or
`paperust-xteink-c3-<4 hex digits>.local`), the digits from its MAC address, as an `_http._tcp`
service on port 8080. While the reader's printer runs, which has its own announcement, the
name is not announced.

### remote.txt

The image keeps its settings in `/.config/paperust/remote.txt` on the card:

```text
# Paperust remote image
version=1
mode=remote
code=7KQ2MXD4
hotspot=auto
```

- `mode`: `remote` or `display`, the mode of the next start. The X3 and X4 image starts in
  display mode whatever it says.
- `code`: the access code, random at the first start and then kept, so that a test rig knows it
  across restarts. You may set your own (4 to 32 letters and digits).
- `hotspot`: `auto` (the hotspot only when no saved network joins), `always` (the hotspot, no
  saved networks) or `never` (only the saved networks, tried until one joins; then also those
  not heard, so that a hidden network joins too).

## Remote mode

The reader runs as on the normal image, with these differences:

- There is no auto-sleep. Holding Power draws the sleep screen as usual, but the device stays on
  the network with the front light off; holding Power again, or `POST /api/wake`, restarts it
  into the reader. It sleeps for real only at 3 % battery or less, on battery.
- The Wi-Fi screens do not change the network: joining the network the image holds, or starting
  its hotspot, succeeds at once, anything else fails, and a scan lists the networks heard at
  start. The services work on that network: the [web file manager](/guides/wifi-file-transfer/)
  on port 80 with its own code, [Calibre](/guides/calibre/), [LocalSend](/guides/localsend/),
  [printing](/guides/printing/) and the [time sync](/guides/clock/).
- The buttons of the device go first; input from the network follows.

## Display mode

The device shows its status screen, then the pictures sent to it. On the device:

- **Power**: the status screen; on the X4 Pro the picture comes back after 10 seconds.
- **Hold Power**: the reader (remote mode, after a restart). On the X3 and X4 it shows the
  status screen instead: that image has display mode only.
- **Hold Up** on the status screen: a new access code, kept in `remote.txt`.

Every button press is also reported to clients (`GET /api/events`), so a program can use them.
A picture is black and white or four grays, sent in the panel's own format: the page converts
any picture the browser can show. On the X3 and X4 the planes of a gray picture wait on the
card, since they do not fit in its memory.

## The page

Open `http://<ip>:8080/` (or the mDNS name) in a browser on the same network and type the access
code. The page shows the screen as it changes; click it to tap, drag to swipe, and use the
buttons of the board under it (a long press when held, or with Shift; the arrow keys and Enter
work too). The **Display** tab takes a picture, scales it to the panel in the orientation you
choose, turns it into black and white or four grays (Floyd-Steinberg or a threshold) and sends
it; in display mode it also lists the buttons pressed on the device. The page switches the mode
and restarts the device.

## The API

Scripts send the code in the `X-Paperust-Code` header. All answers are JSON or the frame, and
are never cached.

| Route                                                      | What it does                                                                                                                                 |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/status`                                          | the board, image, version, mode and the modes this image has, memory, battery, network, the last frame, whether the reader is idle or asleep |
| `GET /api/frame?format=png\|pgm\|raw\|rle&after=N&wait=MS` | the screen, or with `after` the next frame once it comes (at most 30 s). The X3 and X4 send `raw` and `rle` only                             |
| `POST /api/input` with `events=down,confirm,tap:240:400`   | buttons, taps and swipes in the language of the simulator's `--script`; at most 64 wait                                                      |
| `GET /api/idle?wait=MS`                                    | answers once the reader has taken all input and is idle                                                                                      |
| `POST /api/display` with the file field `frame`            | display mode: shows a frame in the panel's format (`gray=1` for four grays, `refresh=full\|half\|fast`)                                      |
| `GET /api/events?after=N&wait=MS`                          | display mode: the buttons pressed on the device                                                                                              |
| `POST /api/wake`                                           | restarts the device out of its emulated sleep                                                                                                |
| `POST /api/mode` with `mode=remote\|display`               | the mode of the next start, then a restart; the X3 and X4 refuse `remote` (409)                                                              |
| `POST /api/restart`                                        | restarts the device                                                                                                                          |

The full list with every answer is in `docs/REMOTE.md` of the
[firmware repository](https://github.com/paperust/paperust). `tools/remote/paperust_remote.py`
there is a Python client (standard library only); its `example_test.py` drives the reader, waits
for idle, saves frames and shows a picture in display mode, against the
[simulator](/developers/simulator/#the-remote-image) or a device by its address:

```sh
python3 tools/remote/example_test.py http://<ip>:8080/ <code>
```

## Security

- Every request but the page and its sign-in needs the access code: the cookie the page sets, or
  the `X-Paperust-Code` header. The page signs in with a form posted to `/`; after 10 wrong
  codes every request is refused until a restart or a press of Power on the device.
- Requests must address the device by its IP or mDNS name (`Host`), and pages of other sites are
  refused (`Origin`), against DNS rebinding and forged forms.
- There are no file and no firmware routes. Files and updates go through the web file manager
  and the settings, as on the normal image.
- The connection is plain HTTP: anyone on an open network can read the code and the screen. With
  the code, someone can do whatever a person holding the reader can, including deleting books
  and starting an update from a `/firmware.bin` already on the card. Use your own network or the
  image's WPA2 hotspot.
- A client gets 2 seconds to send its request and 2 to take its answer, plus a second per
  64 KiB, so a slow client cannot hold the reader.

## Leaving the remote image

Install the normal image (`paperust-<board>.bin`) as any update:

- in remote mode, as `/firmware.bin` through **Settings → Device → Firmware update** (copy it to the card,
  or upload it with the web file manager on port 80);
- in either mode, as `/force_update.bin`, which the remote image installs at startup before it
  brings up its network;
- over USB, as in [Installing](/guides/installing/).

Display mode has no settings: hold Power to get to remote mode first (on the X3 and X4, use
`/force_update.bin` or USB). `remote.txt` stays on the card and does nothing on the normal image.

If the first start after installing never gets a network, restart the device while it still
shows "No network yet" (a reset over USB, or its power taken away): the image is not confirmed
until it has shown its first real screen, so the device goes back to the image it ran before
(see [Rollback](/guides/installing/#rollback)). In remote mode, a button also starts the reader
without the API, from which **Settings → Device → Firmware update** installs the normal image.
