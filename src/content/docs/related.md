---
title: Related projects
description: The Xteink devices and the other open-source firmwares for them that Paperust was written with an eye on.
---

Paperust is an independent project. It was written with an eye on the firmwares below; where its
behaviour is compared with one of them, the [comparison page](/differences/) says so.

## Device maker

**[Xteink](https://www.xteink.com)** makes the X4 Pro, X4 and X3 pocket e-paper readers that
Paperust runs on, and ships them with its own stock firmware. User guides for each model are on
the [Xteink user guide page](https://www.xteink.com/pages/user-guide). Paperust is not affiliated
with Xteink.

## Other firmwares

| Project                                                              | Language | Devices                                                                  | How Paperust relates to it                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PapyriX](https://github.com/bigbag/papyrix-reader)                  | C++      | Xteink X3, X4, X4 Pro, X4 v2 Classic, Seeed reTerminal Sticky, Murphy M4 | Paperust contains code derived from PapyriX (MIT, see [License](/license/)), keeps its partition layout and writes its board tag so both can sit on one device and its updater installs Paperust, reads the same SD card and imports its settings once. Page layout, panel drivers, images and UI scenes are checked against the output of PapyriX code. |
| [CrossPoint](https://github.com/crosspoint-reader/crosspoint-reader) | C++      | Xteink X3, X4, X4 Pro, X4 Classic and other ESP32 e-paper readers        | A reference for features and interface ideas. No CrossPoint code is used.                                                                                                                                                                                                                           |
| [CrossInk](https://github.com/uxjulia/CrossInk)                      | C++      | as CrossPoint                                                            | A personal fork of CrossPoint with its own typography and reading statistics. A reference for interface ideas.                                                                                                                                                                                      |

The device lists are those the projects give in their READMEs; check them there for the current
state.
