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
| Heap measurements                            | Docker, valgrind massif (`tools/heap`)                             |
| Flashing and the USB log                     | host, `esptool` and `espflash` from the Nix shell                  |

Docker on macOS cannot pass USB devices through, so the container only builds the image and the
host writes it.

## The dev shell

The flake pins a stable Rust with `clippy`, `rustfmt`, `cargo-nextest` and `cargo-fuzz`, plus
`just`, Python with Pillow for the tools, and `esptool` and `espflash`. On Linux it adds the libraries of the simulator window.

```sh
nix develop                     # enter the shell
nix develop -c just check       # or run one command in it
```

## Recipes

| Recipe                           | What it does                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `just siblings`                  | install the shared Cargo `[patch]` configuration above the checkouts                                       |
| `just check`                     | `cargo fmt --check`, `cargo clippy -D warnings` (also with the simulator window), `cargo test --workspace` |
| `just test`                      | `cargo test --workspace`; here and in `just check` with the FatFs file locking of `tools/fatlock`          |
| `just sim [board] [args]`        | the [simulator](/developers/simulator/), headless                                                          |
| `just sim-window [board] [args]` | the simulator in a window                                                                                  |
| `just fuzz [seconds] [targets]`  | [fuzzing](/developers/verification/#fuzzing)                                                               |
| `just fuzz-all [seconds]`        | every fuzz target for the given time (120 s by default), as the CI is to run them                          |
| `just heap`                      | peak heap under valgrind in a container; the table goes to `out/heap/heap.txt`                             |
| `just fw [board]`                | firmware image in Docker: `x4pro` or `xteink-c3`                                                           |
| `just fw-remote [board]`         | the [remote image](/guides/remote/) of the board: `out/fw/paperust-<board>-remote.bin`                     |
| `just fw-cable [board]`          | the [test image](/developers/verification/#device-check-over-usb): `out/fw/paperust-<board>-cable.bin`     |
| `just cable-check [board] [port]` | one scenario on the simulator and, with a port, on a device; their frames compared                        |
| `just backup-flash FILE`         | read the whole flash of the device into FILE (ESP32-S3)                                                    |
| `just sign IMAGE [KEY]`          | sign a firmware image in place (Ed25519); without KEY, `PAPERUST_SIGNING_KEY` or the development key        |
| `just release-files VERSION`     | both images and the signed manifest of a release in `out/release`, with the release key                    |
| `just keygen PATH`               | make a signing key outside the repository and print its public half for `RELEASE_KEYS`                    |
| `just flash-app1 [board]`        | write the image to `app1` and select it (ESP32-S3)                                                         |
| `just boot-app0`                 | select `app0` again                                                                                        |
| `just slot`                      | show which slot boots next                                                                                 |
| `just monitor`                   | the USB log                                                                                                |

`just check` is the exit criterion for every change, in every repository. The goldens it compares
against are committed under `testdata/golden`, so it does not need Docker.

## Firmware

```sh
nix develop -c just fw x4pro         # X4 Pro -> out/fw/paperust-x4pro.bin
nix develop -c just fw xteink-c3     # X3 + X4 -> out/fw/paperust-xteink-c3.bin
```

The remote images (see [Remote image](/guides/remote/)) are the same firmware with the Cargo
feature `remote`:

```sh
nix develop -c just fw-remote x4pro       # -> out/fw/paperust-x4pro-remote.bin, remote and display mode
nix develop -c just fw-remote xteink-c3   # -> out/fw/paperust-xteink-c3-remote.bin, display mode only
```

They keep the descriptor name and the board tag and add `+remote` to the version, so the images
install each other. `just fw` fails if a normal image contains the name of the remote API
(`paperust-remote-api`), and `just fw-remote` if a remote image does not; CI builds them all. To check a built image as the updater of a board does:
`cargo run -p paperust-platform --features dev-key --example verify_image -- x4pro out/fw/paperust-x4pro-remote.bin`.

The test image, Cargo feature `cable`, is built with `just fw-cable` and has the version suffix
`+cable`. A computer drives it over the USB cable
([Device check over USB](/developers/verification/#device-check-over-usb)). `just fw` fails if a
normal image contains the name of its protocol (`paperust-cable-protocol`).

### Signing

Every update path of Paperust requires an Ed25519 signature on a Paperust image (see
[Installing](/guides/installing/#signatures)). `just fw`, `just fw-remote` and `just fw-cable` build with the
Cargo feature `dev-key`, which makes the image trust the development key whose private half is
committed in `crates/paperust-platform/keys`, and sign the image with that key, so a build of
your own installs on a device running another build of your own. A release image trusts only
the release keys and is signed with the release key, which never enters a repository:

```sh
nix develop -c just keygen ~/.paperust/release-1.pem   # once; add the printed key to RELEASE_KEYS
PAPERUST_RELEASE=1 PAPERUST_SIGNING_KEY=~/.paperust/release-1.pem nix develop -c just fw x4pro
```

Any non-empty `PAPERUST_RELEASE` means a release. A release build fails while `RELEASE_KEYS` is
empty, when `PAPERUST_SIGNING_KEY` is not set or names the development key, and a local build
fails when `PAPERUST_SIGNING_KEY` names any other key. After signing, each image is checked: the
development key's name is in a local image and in no release image, and `verify_image` checks
the file with the keys of its kind of build. The signature lives in reserved bytes of `esp_app_desc_t`, so the image keeps the layout the PapyriX
updater checks. Details: `docs/RELEASE.md` in the paperust repository.

`PAPERUST_FW_FEATURES` adds firmware features to any of these builds. `rollback-test` makes an image
that panics 10 seconds after its first screen while it is still unconfirmed, to check on a
device that the next start goes back to the previous slot (leave it awake for those 10 seconds:
a sleep or an update before then confirms it); never install it for reading.

The firmware is a separate Cargo workspace (`firmware/paperust-fw`) on Rust `std` over ESP-IDF
5.5 (`esp-idf-svc`). The Docker image `espressif/idf-rust` carries the Xtensa toolchain for the
ESP32-S3 and the RISC-V one for the ESP32-C3, and runs natively on arm64. `cargo` target
directories, the ESP-IDF build and the Cargo registry live in named Docker volumes, so only the
first build takes several minutes.

One image serves each chip family; the boards are descriptors in `paperust-platform`, and the
Cargo feature names the chip:

- **X4 Pro**: target `xtensa-esp32s3-espidf`, feature `esp32s3` (`just fw x4pro`).
- **X3 / X4**: target `riscv32imc-esp-espidf`, feature `esp32c3` (`just fw xteink-c3`), its own
  `sdkconfig.c3.defaults` (16 MB flash in DIO mode, no PSRAM). One image serves both boards and
  picks the board at start.

Both images use the same partition table as PapyriX, `espflash save-image` turns the ELF into an
application image, and the recipe checks that it fits the slot. See [Installing](/guides/installing/)
to flash it.

## Library repositories

The general-purpose libraries live in their own repositories under [github.com/paperust](https://github.com/paperust)
(see [Architecture](/developers/architecture/#repositories)) and are git dependencies of the
firmware. To work on several of them together, check them out side by side and install the
shared Cargo configuration in their parent directory; it redirects every git dependency to the
local checkout with `[patch]` and sets the directories of the test data that tests read from
other repositories (`PAPERUST_FORMATS_DIR`, `PAPERUST_IMAGE_DIR`):

```text
<root>/.cargo/config.toml   installed by `just siblings` from tools/siblings/config.toml
<root>/paperust/            the product crates, the firmware and the simulator
<root>/paperust-epd/        <root>/paperust-image/      <root>/paperust-net/
<root>/paperust-text/       <root>/paperust-fonts/      <root>/paperust-hyphen/
<root>/paperust-layout/     <root>/paperust-formats/    <root>/paperust-drivers/
<root>/paperust-doc/
```

```sh
cd paperust && nix develop -c just siblings
```

Cargo loads every patch in every workspace, so all the patched checkouts must be present. Until
the repositories are published, `Cargo.lock` must already hold the patched packages. Every
library builds and tests on its own with `nix develop -c just check` in its checkout. The CI of
each repository that depends on other libraries checks out the other library repositories and
the firmware repository next to it and copies `tools/siblings/config.toml` the same way.
`paperust-doc`, `paperust-text`, `paperust-image`, `paperust-epd` and `paperust-drivers` depend on
no other repository, and `paperust-formats` only on `paperust-doc` and `paperust-text`, which
Cargo fetches from GitHub: their CI checks out the repository alone.
