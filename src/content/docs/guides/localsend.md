---
title: LocalSend
description: Receive files from the LocalSend app over plain HTTP into /received.
---

[LocalSend](https://localsend.org) is an open-source app that sends files to nearby devices over
Wi-Fi. Paperust receives files from it.

:::note
The receiver passes its tests against a simulated sender, but is not yet checked with the real
LocalSend app or on a device.
:::

## Start the receiver

1. On the reader, open **Apps → LocalSend**.
2. Choose **Recent**, **Join Network** or **Create Hotspot** (see
   [Wi-Fi and file transfer](/guides/wifi-file-transfer/)). On the hotspot, join the `Paperust`
   network from the sending device. A password typed for a new network is saved without asking.
3. The screen shows `Waiting for files...`, the network and the address, `Device: Paperust` and
   the reminder `Turn encryption off in LocalSend settings.`

## Send files

1. In the LocalSend settings on the sender, turn **Encryption** off. Paperust speaks plain HTTP;
   the HTTPS that LocalSend uses by default is not supported.
2. Pick the files and choose **Paperust** from the device list.

The receiver accepts every request without asking. While a file arrives the screen shows its
name, a progress bar and `X / Y KB`; afterwards `Files received: N (/received)` and the name of
the last file.

## Where files go

Files go to `/received` on the card. A file is written to a temporary file and moved into
`/received` only when it is complete, so an interrupted transfer leaves nothing behind. A name
that is already taken gets ` (1)` to ` (99)` appended. Names are made safe: `../../evil.txt`
becomes `/received/evil.txt`.

`/received` is a normal folder: if your books folder is `/books`, set the books folder to `/` to
see it in the library, or move the files.

## Limits

- One sender session at a time; another sender gets "busy" until the session ends. A session
  expires after 60 s without activity.
- At most 16 files per session, up to 256 MB each.
- A file that would leave less than 16 MiB free on the card is refused.
- A transfer that stalls for 2.5 s is dropped; the screen counts it as not received.
- Uploads must come from the address that prepared the session.

## Stop

**Back** or **Power** stops the receiver and Wi-Fi. If the connection is lost the screen says
`Wi-Fi connection lost` and receiving resumes when it returns. `LocalSend start failed` means the
receiver could not start; press Power to try again.

## Security

The receiver has no password and does not ask before accepting. Any device that can reach the
reader can send it files. On the hotspot, that is whoever has its password. Use a trusted network and stop the receiver after
the transfer.
