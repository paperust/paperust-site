---
title: The simulator
description: paperust-sim runs the firmware's application on a PC, headless with a script of steps or in a window.
---

`paperust-sim` runs the same application as the firmware (`paperust-app::Shell`), under the same
loop (`paperust-runtime`), against a directory that stands in for the SD card. It has three modes: headless, which applies a script of
steps and writes every shown frame as a PGM image, a window with keys and the mouse, and the
remote image, driven over HTTP.

## Run it

```sh
nix develop -c just sim x4pro --script down,power,idle,tap:400:400,power-hold
nix develop -c just sim-window x4pro
```

`just sim BOARD ARGS` runs `cargo run -p paperust-sim -- --board BOARD ARGS`; `just sim-window`
adds the `window` feature and `--window`.

| Option                  | Meaning                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `--board x4pro\|x4\|x3` | the board, including the 792×528 panel of the X3 and the memory profile (default `x4pro`)    |
| `--sd DIR`              | directory used as the SD card (default `out/sdcard`)                                         |
| `--out DIR`             | where frames go (default `out/sim`)                                                          |
| `--script STEPS`        | comma-separated steps, see below                                                             |
| `--plugged UTC`         | external power connected, the time of day in UTC seconds at the start: sleep shows the clock |
| `--ntp SERVER`          | an NTP server a time sync really asks; repeatable. Without one the sync fails                |
| `--updates URL`         | a folder with a release (`http`, ends in `/`) for the update over Wi-Fi; repeatable. Without one no server answers |
| `--web PORT`            | after the script, serve the card on `127.0.0.1:PORT` until stopped, the reader kept as it is |
| `--web-code CODE`       | the access code of `--web` instead of a random one (for scripts)                             |
| `--mdns PORT`           | with `--web`, the reader's mDNS responder on `127.0.0.1:PORT` (`paperust.local`, `_http._tcp`) |
| `--layout-thread`       | lay out books on a thread in idle time, as the X4 Pro does; always so with `--window` and `--remote` on that board |
| `--window`              | interactive window (needs the `window` feature)                                              |
| `--remote PORT`         | instead of a script: the remote image on `127.0.0.1:PORT` (0: any free port), see below      |
| `--remote-mode MODE`    | `remote` (the reader) or `display`, instead of the mode in `remote.txt`                      |
| `--remote-code CODE`    | the access code of `--remote` instead of the one in `remote.txt`                             |
| `--cable`               | instead of a script: the test image, its USB port the standard streams, see below            |

## Script steps

| Step                                                  | Meaning                                                   |
| ----------------------------------------------------- | --------------------------------------------------------- |
| `up`, `down`, `power`                                 | short presses                                             |
| `up-hold`, `down-hold`, `power-hold`                  | long presses (0.4 s or more)                              |
| `up-repeat:N`, `down-repeat:N`                        | held for N repeats                                        |
| `tap:X:Y`                                             | a tap at a point of the screen                            |
| `swipe-left`, `swipe-right`, `swipe-up`, `swipe-down` | a swipe across the middle of the screen                   |
| `idle`                                                | run background work, such as layout, to the end           |
| `restart`                                             | restart the device, as a wake from deep sleep does        |
| `wait:S`                                              | S seconds pass, with auto-sleep; `wait:600` is 10 minutes |
| `unplug`                                              | external power goes away                                  |

Every step other than `wait` takes one simulated second, so reading time adds up in a script.
There is no step for the Back key under the screen.

A script lays out books on the thread of the loop, so its frames are the same in every run; with
`--layout-thread` the page counts can differ from run to run until an `idle` step.

Headless frames are written as `out/sim/<board>-NN.pgm`, one line per frame on standard output
with its status. Frames shown on the way, such as the progress of a long layout, are saved too.
Gray levels of smoothed text appear as 85 and 170.

## Coordinates and orientation

- `tap:X:Y` and the mouse in the window use portrait screen coordinates, 480×800 on the X4 Pro,
  as the panel is held upright. The window also shows the panel upright.
- PGM frames are saved in the reading orientation: a landscape page is 800×480.
- `swipe-*` directions are as the reader sees the shown screen.

## Window keys

Arrows are Up and Down, `P` is Power (hold it to sleep or wake), `Esc` quits. In a book, hold an
arrow to jump a chapter. The mouse is the finger on the touch screen.

## Network in the simulator

- Wi-Fi requests are answered at once with `127.0.0.1`. A scan finds three networks: an open
  `Paperust Cafe`, a secured `Home` and a weak `Neighbour`. As on the device when an answer comes
  in the same pass of the loop, the answer's screen shows first and then the press's own frame,
  so `Scanning...` and `Connecting...` do not show.
- `--web PORT` serves the card with the same web file manager as the device (`paperust-web`),
  on a thread of its own with the device's limits.
  Requests from pages of another origin, or for another host name than `127.0.0.1` or
  `localhost`, get 403. As on the
  device, every request but the page needs the access code it prints at the start (or the one
  of `--web-code`). `tools/web/WebServerSmoke.py --host 127.0.0.1 --port PORT --code CODE` runs
  against it. The reader stays as the script left it while the card is served, so its memory and
  the server's add up as on the device (`just heap` measures them so).
- Calibre is answered with `Calibre not found`; there are no LocalSend senders or print clients.
  Those exchanges are tested against fake peers on `127.0.0.1` in the `paperust-net` tests.
- `--ntp SERVER` makes a real SNTP request with the device's own client; its time becomes the
  simulator's clock.
- `--updates URL` really downloads the release, whose manifest may be signed with the development
  key; a device takes only a release key.
- A firmware update only checks the image as the firmware does (the board, and the signature
  against the keys of a local build, the development key included); nothing is written. A
  firmware upload over `--web` is checked the same way, strictly, as on the device.
- `--mdns PORT` runs the same mDNS responder as the device beside the web server, on a loopback
  port without multicast; `dig @127.0.0.1 -p PORT paperust.local` and
  `dig @127.0.0.1 -p PORT _http._tcp.local PTR` query it.

## The remote image

```sh
nix develop -c just sim-remote 8080 x4pro   # the page and the API on http://127.0.0.1:8080/
nix develop -c just remote-smoke            # the example test of tools/remote against it
```

`--remote PORT` runs the remote image of the firmware (`paperust-remote`; its design and API are
in `docs/REMOTE.md` of the firmware repository) on real time until stopped. It prints the address
and the access code, which `remote.txt` in the card's data folder keeps (random at the first
start). In remote mode the reader runs as usual: every frame is kept for clients and the input of
`POST /api/input` takes the language of `--script` (input steps only). In display mode there is no
reader: a status screen, then the frames clients send to `POST /api/display`. The page at `/`
mirrors the screen, sends buttons, taps and swipes, and in display mode converts a picture and
sends it. A restart (`/api/restart`, `/api/wake` after sleep, a mode switch) builds the image anew
and keeps the address.

The link is the network `Home` of the simulated radio on `127.0.0.1` (a hotspot with
`hotspot=always` in `remote.txt`); only `127.0.0.1:PORT` and `localhost:PORT` are accepted as
host names. `tools/remote/paperust_remote.py` is a Python client of the API; its
`example_test.py` runs against the simulator or a device by address. On a device the same API
comes with the [remote image](/guides/remote/) (`just fw-remote`).

## The test image

```sh
nix develop -c just cable-check x4pro   # the scenario of the device check on the simulator
```

`--cable` runs the test image of the firmware on real time: requests on the standard input, answers
on the standard output, as a device gives them over USB. A restart builds the image anew; a sleep
ends by its timer. `tools/cable/paperust_cable.py` is the client. See
[Device check over USB](/developers/verification/#device-check-over-usb).
