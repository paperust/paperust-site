---
title: LocalSend
description: Receive files from the LocalSend app into /received, over HTTPS on the X4 Pro.
---

[LocalSend](https://localsend.org) is an open-source app that sends files to nearby devices over
Wi-Fi. Paperust receives files from it.

:::note
The receiver was run on an X4 Pro with requests sent by `curl`, and on a computer with the
command-line sender of LocalSend. It is not yet checked with the LocalSend app itself or on an X3
or X4.
:::

## Start the receiver

1. On the reader, open **Apps → LocalSend**.
2. Choose **Recent**, **Join Network** or **Create Hotspot** (see
   [Wi-Fi and file transfer](/guides/wifi-file-transfer/)). On the hotspot, join the `Paperust`
   network from the sending device. A password typed for a new network is saved without asking.
3. The screen shows `Waiting for files...`, the network and the address and `Device: Paperust`. The
   X3 and the X4 add the reminder `Turn encryption off in LocalSend settings.`

## Send files

1. On the X4 Pro leave the settings of LocalSend as they are: files come over HTTPS, which
   LocalSend uses by default, or over HTTP if **Encryption** is off. The X3 and the X4 have no
   memory for HTTPS, and Paperust 0.1.1 and older take HTTP only: there, turn **Encryption** off in the
   LocalSend settings on the sender.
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
- A transfer that stalls for 5 s is dropped; the screen counts it as not received.
- Uploads must come from the address that prepared the session.

## Stop

**Back** or **Power** stops the receiver and Wi-Fi. If the connection is lost the screen says
`Wi-Fi connection lost` and receiving resumes when it returns. `LocalSend start failed` means the
receiver could not start; press Power to try again.

## Security

The receiver has no password and does not ask before accepting. Any device that can reach the
reader can send it files. On the hotspot, that is whoever has its password. Use a trusted network and stop the receiver after
the transfer.

Over HTTPS a listener on the network cannot read the files. The X4 Pro makes its key once and keeps
it in `/.config/paperust/localsend.txt`; senders know the reader by it. Delete the file for a new
key.
