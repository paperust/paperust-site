---
title: Auto-sleep
description: Sleep after a set time without input, and what keeps the device awake.
---

The device goes to sleep after a set time without input, as PapyriX does.

:::note
Auto-sleep after 5 minutes is checked on an X4 Pro; on the X3 and X4 it is not yet checked.
:::

## Setting

**Settings → Device → Auto sleep**: `5 min`, `10 min`, `15 min`, `30 min` or `Never`. The default is
10 minutes, as in PapyriX. The value is [imported from PapyriX](/guides/migrating/) on the first
start.

## What counts as activity

The timer restarts on:

- any input: buttons, touches and gestures;
- start and wake;
- a network link: while a network service screen (file transfer, LocalSend, printer and the
  others) is connected to a network or runs the hotspot. Scanning, typing a password, connecting
  and a lost connection do not keep the device awake;
- long work on the screen: opening a book, applying settings, laying out a book to its end;
- laying out the open book in the background.

Long work counts from its end, so the device never falls asleep right after a long layout.

## Going to sleep

Auto-sleep takes the same path as holding Power:

- the open book saves its place, the reading session ends;
- a network screen stops Wi-Fi first;
- an app such as 2048 saves first, and may refuse (for example if the save fails); the next try
  comes after another full timeout;
- with external power and a known time, the [clock](/guides/clock/) is shown instead of sleeping;
  with "Clock on battery: Power saving" the deep-sleep clock is shown.

Auto-sleep does not act while the clock is shown on external power.

## Compared with PapyriX

- The CPU frequency is not lowered when idle.
- The front light has its own [light timer](/guides/front-light/#light-timer).
