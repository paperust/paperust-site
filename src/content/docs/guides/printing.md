---
title: Printing to the reader
description: Use the reader as a driverless IPP printer; printed pages are shown on the screen and saved in /printouts.
---

Paperust can act as a driverless network printer. A computer or phone on the same network prints
a page, and the page appears on the e-paper screen.

:::note
The printer passes its tests against a simulated IPP client, but is not yet checked with real
clients (macOS, iOS, CUPS) or on a device.
:::

## Start the printer

1. On the reader, open **Apps → Printer**.
2. Choose **Recent**, **Join Network** or **Create Hotspot** (see
   [Wi-Fi and file transfer](/guides/wifi-file-transfer/)). A password typed for a new network is
   saved without asking.
3. The screen shows the network and the address, the printer URI
   `ipp://<ip>:631/ipp/print`, `Pages printed: N`, `Printouts: N (/printouts)` and
   `Waiting for print...`.

## Print

The printer announces itself over mDNS (Bonjour) as `Paperust`, service `_ipp._tcp` with the
`_universal` subtype, at `paperust.local:631`, from the reader's one mDNS responder (if another
printer on the network is already called `Paperust`, the reader takes `Paperust (2)`, and
`paperust-2.local` if the name is taken). Its model name is `Paperust E-Reader`. It accepts
`image/urf` and `image/pwg-raster`, the raster formats of driverless printing, and reports
monochrome, one-sided printing.

If the printer is not discovered, add it by the URI shown on the screen. With CUPS on Linux, for
example:

```sh
lpadmin -p Paperust -E -v ipp://<ip>:631/ipp/print -m everywhere
```

## What you get

- Each page is scaled to the screen and dithered (Floyd–Steinberg). When the job is done, its
  first page is shown with a full refresh, and `Pages printed` counts all of its pages.
- Every page of a job is printed, up to 64 (as many as the screen pages through); pages beyond
  that are read and dropped.
- Each page is saved as a 1-bit BMP the size of the screen in portrait,
  `/printouts/print-NNNNNN.bmp`. While the job is read, each finished page waits in a temporary
  file; when the job is accepted, the pages take the next free numbers in order.
- If a page cannot be written to its temporary file (the card is nearly full), the job prints
  nothing. If a page cannot take its name, the pages before it stay saved and the rest are
  dropped.
- Up and Down page through the last 64 printouts. Back or Power on a page returns to the printer
  screen.
- `The last job did not print` after a failed job, for example when the card is nearly full: a
  page that would leave less than 16 MiB free is refused.

## Limits

- One client at a time.
- A connection may last at most 120 s, and a request that stops sending for 5 s is dropped.
- There is no name conflict resolution: two Paperust readers on one network announce the same
  name.

## Stop

On the printer screen, **Back** or **Power** stops the printer and Wi-Fi. `Wi-Fi connection lost`
means the network is gone; printing resumes when it returns. `Printer start failed` means the
server could not start; press Power to try again.

## Security

The printer has no password and accepts jobs from anyone who can reach it. On the hotspot, that
is whoever has its password.
