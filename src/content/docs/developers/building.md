---
title: Building with Nix and Docker
description: The host dev shell from Nix, firmware builds in Docker, flashing from the host.
---

Nothing is installed system-wide: no `cargo install`, `espup` or `pip`. Every tool comes from the
Nix dev shell or runs in Docker. You need [Nix](https://nixos.org) with flakes and Docker.

| Task                                         | Where it runs                                                      |
| -------------------------------------------- | ------------------------------------------------------------------ |
| Host build, tests, simulator, fuzzing        | Nix dev shell (`flake.nix`)                                        |
| Firmware build for the ESP32-S3 and ESP32-C3 | Docker, `espressif/idf-rust`, pinned by digest in the `justfile`   |
| C++ oracles from `papyrix-reader`            | Docker, `docker/oracle.Dockerfile` (their CMake files need GNU ld) |
| Heap measurements                            | Docker, valgrind massif (`tools/heap`)                             |
| Flashing and the USB log                     | host, `esptool` and `espflash` from the Nix shell                  |

Docker on macOS cannot pass USB devices through, so the container only builds the image and the
host writes it.

## The dev shell

The flake pins a stable Rust with `clippy`, `rustfmt`, `cargo-nextest` and `cargo-fuzz`, plus
`just`, the tools for the C++ oracles (`cmake`, `make`, `expat`, Python with Pillow) and
`esptool` and `espflash`. On Linux it adds the libraries of the simulator window.

```sh
nix develop                     # enter the shell
nix develop -c just check       # or run one command in it
```

## Recipes

| Recipe                           | What it does                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `just check`                     | `cargo fmt --check`, `cargo clippy -D warnings` (also with the simulator window), `cargo test --workspace` |
| `just test`                      | `cargo test --workspace`                                                                                   |
| `just sim [board] [args]`        | the [simulator](/developers/simulator/), headless                                                          |
| `just sim-window [board] [args]` | the simulator in a window                                                                                  |
| `just fuzz [seconds] [targets]`  | [fuzzing](/developers/verification/#fuzzing)                                                               |
| `just heap`                      | peak heap under valgrind in a container; the table goes to `out/heap/heap.txt`                             |
| `just oracle <command>`          | the [C++ oracles](/developers/verification/#c-oracles) in a container                                      |
| `just fw [board]`                | firmware image in Docker: `x4pro` or `xteink-c3`                                                           |
| `just flash-app1 [board]`        | write the image to `app1` and select it (ESP32-S3)                                                         |
| `just boot-app0`                 | select `app0` again                                                                                        |
| `just slot`                      | show which slot boots next                                                                                 |
| `just monitor`                   | the USB log                                                                                                |

`just check` is the exit criterion for every change. The goldens it compares against are
committed under `testdata/golden`, so it does not need Docker.

## Firmware

```sh
nix develop -c just fw x4pro         # X4 Pro -> out/fw/paperust-x4pro.bin
nix develop -c just fw xteink-c3     # X3 + X4 -> out/fw/paperust-xteink-c3.bin
```

The firmware is a separate Cargo workspace (`firmware/paperust-fw`) on Rust `std` over ESP-IDF
5.5 (`esp-idf-svc`). The Docker image `espressif/idf-rust` carries the Xtensa toolchain for the
ESP32-S3 and the RISC-V one for the ESP32-C3, and runs natively on arm64. `cargo` target
directories, the ESP-IDF build and the Cargo registry live in named Docker volumes, so only the
first build takes several minutes.

- **X4 Pro**: target `xtensa-esp32s3-espidf`, feature `x4pro`.
- **X3 / X4**: target `riscv32imc-esp-espidf`, feature `xteink-c3`, its own `sdkconfig.c3.defaults`
  (16 MB flash in DIO mode, no PSRAM). One image serves both boards and picks the board at start.

Both images use the partition table of PapyriX, `espflash save-image` turns the ELF into an
application image, and the recipe checks that it fits the slot. See [Installing](/guides/installing/)
to flash it.

## Module repositories

Reusable parts live in their own repositories under
[github.com/paperust](https://github.com/paperust) (see [Architecture](/developers/architecture/)).
They are regular Cargo dependencies. To work on a module and the application together, check the
module out next to the `paperust` repository and point the dependency at the local copy with a
Cargo `[patch]` section.
