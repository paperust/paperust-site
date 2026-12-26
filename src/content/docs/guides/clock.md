---
title: Clock and time sync
description: The clock shown while charging, the deep-sleep clock on battery, clock settings and NTP time sync.
---

Paperust has no separate Clock app. The clock is a sleep screen: when the device would go to
sleep and the time is known, it can show a large clock instead.

:::note
The clock while charging and the time sync are checked on an X4 Pro. The clock on battery works in the
simulator and passes its tests, but is not yet checked on a device.
:::

## Where the time comes from

| Board  | Clock chip | Behaviour                                                          |
| ------ | ---------- | ------------------------------------------------------------------ |
| X4 Pro | BM8563     | read at start and once an hour; the system timer counts in between |
| X3     | DS3231     | keeps the time while the device is off; time sync writes it        |
| X4     | none       | the synced time is used once and not kept; no clock asleep         |

Until the time is set, either by an earlier sync or by the chip keeping time, the clock is not
shown and the device sleeps as usual.

## Clock settings

In **Settings → Clock & time**:

| Setting          | Values                                                          | Default    |
| ---------------- | --------------------------------------------------------------- | ---------- |
| Clock            | 24-hour, 12-hour                                                | 24-hour    |
| Date format      | YYYY/MM/DD, DD/MM/YYYY, MM/DD/YYYY, DD.MM.YYYY                  | YYYY/MM/DD |
| Time zone        | IANA zones by region; fixed offsets UTC−12 to UTC+14            | UTC        |
| Clock on battery | Off, Power saving                                               | Off        |
| Sync time        | opens time sync                                                 | —          |

The clock face is the "Big" face of PapyriX: hours and minutes in block digits, the weekday and
date above them, the battery with a charging sign, and a hint at the bottom. Weekdays and the
hint are translated into Russian when the interface is Russian; PapyriX has them in English only.

### Time zone

**Time zone** opens the list of the zones of the region in use, each city with its offset from UTC
now (its offset of January 1970 while the time is not set). `‹ All regions`, or Back, leads to the regions: Europe, Asia, America, Africa, Australia and
Pacific, Atlantic and Indian Ocean, and the fixed offsets. The clock follows the daylight saving
time of the zone by itself, also asleep on battery.

The 434 zones and their rules come from release 2026f of the
[IANA time zone database](https://www.iana.org/time-zones) and are built into the firmware: a
country that changes its rules later needs a firmware update, or a fixed offset meanwhile. The
city names are in English in both interface languages. On the X3 and X4 Pro the
files the reader writes to the card carry the local time; the X4 has no clock chip, and its files
are dated 1980.

## Clock while charging

If external power is connected and the time is known, holding **Power** shows the clock instead
of the sleep screen. The device stays awake and redraws the clock every minute with a fast
refresh. Holding Power again wakes it as after sleep. When the power goes away (no sign of it for
10 s), the device goes to normal sleep.

![The clock while charging: day, date and the time in large digits](/screens/clock.png)

External power on the X4 Pro means the charger reports charging, or USB is connected to a
computer. A charger that has finished charging gives no signal, and the board has no VBUS pin, so
a full battery also counts: the clock starts at 99 % and holds while the charge stays at 95 % or
more. On a full battery that is not plugged in, the clock therefore runs until the charge drops to
95 %.

Auto-sleep does not act while this clock is shown, and the front light is off.

## Deep-sleep clock on battery

With **Clock on battery: Power saving**, the clock is shown also on battery, whenever the device
goes to sleep (holding Power or [auto-sleep](/guides/auto-sleep/)) and the time is known. The
device then sleeps and wakes once a minute, just after the minute changes, to draw the new time,
and sleeps again.

- **Hold Power** (at least 0.4 s) to start the reader normally. A short tap keeps the clock.
- **Connect power** and the next wake starts the reader; after that the clock runs without deep
  sleep, as above.
- On the X4 Pro the minute is redrawn with a fast refresh on a UC8279 panel and a full refresh on
  a UC8179 panel. On the X3 it is a fast refresh on a UC8253 panel and a full one on a UC8279.
- If a refresh fails, the device falls back to normal sleep, woken only by Power.
- There is no low-battery check, as in PapyriX.

The X4 has no clock chip, so it has no clock asleep.

## Time sync

**Settings → Clock & time → Sync time** sets the clock from the network over NTP.

1. Choose **Recent** or **Join Network** (no hotspot: it has no internet). A password typed for a
   new network is saved without asking.
2. The screen shows `Syncing time...` with the network and address, then `Time set` with the time
   and date in your time zone and formats.
3. On failure it shows `Time sync failed`; press Power to try again. `Wi-Fi connection lost`
   means the sync repeats when the network returns.

Back returns to the settings, on the Sync time row.

On the X3 and X4 a book open under the settings is closed while Wi-Fi is on, to free its memory
for the radio. After Back the screen shows `Opening the book` and `Wi-Fi is off: back to your
page` for a moment, then the settings, with the book on the same page. If the device sleeps
meanwhile, it wakes on that page. The X4 Pro keeps the book open.

The servers are those of PapyriX, `pool.ntp.org` and `time.nist.gov`, up to two addresses each,
3 s per address and 10 s in total. Replies are checked: the reply must answer this request, come
from a synchronised server (stratum 1 to 15) and carry a time between 2025 and 2099. The time is
corrected by half the round trip and written to the clock chip.

There is no scheduled sync and no server list in the settings. Other network apps do not sync
the time.
