---
title: Front light
description: Brightness, warmth, the light timer and smooth fades of the X4 Pro front light.
---

The X4 Pro has a front light with a cool and a warm LED strip. The X3 and X4 have none, and the
light settings do not appear there.

:::note
The front light works in the simulator and passes its tests, but is not yet checked on a device.
:::

## Settings

The last four rows of **Settings → Display**:

| Setting      | Values                         | Default |
| ------------ | ------------------------------ | ------- |
| Brightness   | 0 % to 100 %; 0 % is off       | 0 %     |
| Warmth       | 0 % to 100 % warm light        | 50 %    |
| Light timer  | Off, 30 s, 1 min, 2 min, 5 min | Off     |
| Smooth light | Off, On                        | Off     |

Brightness and Warmth open a stepper: tap `−`, `+` or the bar, or press **Up** and **Down**; each step
is 10 %. **Done** or **Power** keeps the level, **Back** or a tap outside puts the one before back. A
change shows at once, before you leave the settings.

**Brightness** and **Warmth** are also in the book menu, before the bookmarks, so you can change
them while reading: there each press adds 10 %, and after 100 % it goes back to 0 %. They are applied and saved at once.

## Light timer

With a timer set, the light goes off after that long without input, and comes back with the next
button press or touch.

## Smooth light

With smooth light on, the light fades over 500 ms when it turns on or off, or when a level changes
during a fade. Other changes are immediate.

## Sleep

When the device goes to sleep, the light goes off (with smooth light it fades out while the sleep
screen is drawn), and then the device sleeps. The light is also off on the clock
shown while charging.

## How it works

The levels follow PapyriX: the duty cycle grows quadratically with brightness (1 % gives a duty of
1, 100 % gives full on), then is split between the cool and the warm strip by warmth. The PWM runs
at 10 kHz with 10 bits on GPIO8 (cool) and GPIO9 (warm).

PapyriX keeps brightness and warmth in NVS; Paperust keeps them in `settings.txt`. They are not
imported from PapyriX. The light timer and smooth light are, once, on the
[first start](/guides/migrating/).
