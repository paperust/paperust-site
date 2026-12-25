# paperust-site

The documentation site, built with Astro and Starlight.

Documentation, features, roadmap and setup guides of [Paperust](https://github.com/paperust/paperust),
an independent, open-source e-reader firmware in Rust for [Xteink](https://www.xteink.com) e-paper
readers. The site is static: Astro with the Starlight theme builds it into `dist/`, and Cloudflare
Workers static assets serve it at https://paperust.com.

## Running and building

Tools come from Nix only: Bun and `just` from `flake.nix`; Astro, Starlight and wrangler from
`package.json` (locked in `bun.lock`).

```sh
nix develop -c just install      # bun install --frozen-lockfile
nix develop -c just dev          # local dev server with live reload
nix develop -c just build        # bun --bun astro build -> dist/
nix develop -c just check        # tests, astro check, then the build
nix develop -c just check-sync   # READMEs vs site, after a build (see below)
nix develop -c just dry-run      # wrangler deploy --dry-run, publishes nothing
nix develop -c just deploy       # wrangler deploy (needs a Cloudflare login)
```

## Deployment

A push to `main` builds and publishes the site from GitHub Actions
([.github/workflows/deploy.yaml](.github/workflows/deploy.yaml)): `bun install --frozen-lockfile`,
`bun test src`, `astro check`, `astro build`, then `wrangler deploy`. Pull requests only check and
build. The workflow reads the repository secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit) and
`CLOUDFLARE_ACCOUNT_ID`. [wrangler.jsonc](wrangler.jsonc) serves `dist/`, with the Starlight 404
page for unknown paths. [worker/index.ts](worker/index.ts) runs first: it redirects plain HTTP and
`www.paperust.com` to https://paperust.com. Keep the zone setting "Always Use HTTPS" off: the X3 and
X4 download updates from `dl.paperust.com` over plain HTTP. The sitemap and the canonical URLs use
https://paperust.com; `SITE_URL` at build time overrides it.

## Structure

```text
astro.config.mjs          Starlight setup and the sidebar order
src/content/docs/         the pages, Markdown and MDX; the path is the URL
  index.mdx               home: what it is, key features, supported devices
  features.md roadmap.md differences.md related.md license.md
  install.mdx             the web installer
  guides/                 installing, migrating, Wi-Fi, Calibre, LocalSend, printing, clock, ...
  interface/              screen map and interface design notes
  developers/             building, simulator, architecture, verification
src/assets/ src/styles/   logo and custom CSS
src/installer/            the web installer: flash layout, esptool-js, the page
public/install/           boot-slot selectors (tools/otadata.py of the firmware repository)
worker/index.ts           redirects to https://paperust.com; the release for the installer
public/screens/           simulator screenshots (tools/screens.py)
tools/screens.py          remakes the screenshots
tools/check-sync.py       checks that the READMEs and the site agree
```

## The web installer

`/install/` writes a release into a reader from the browser, over Web Serial with
[esptool-js](https://github.com/espressif/esptool-js). `src/installer/flash.ts` holds the layout of
the flash and the checks of an image and has the tests (`bun test src`); `device.ts` talks to the
reader and `ui.ts` runs the page. The files of the release come from `/firmware/…`, which
`worker/index.ts` passes on from `dl.paperust.com`, because neither GitHub nor the mirror lets a
page read them. `astro dev` has no `/firmware/`. A change of the partition table or of the manifest
in the firmware needs the same change here.

## Screenshots

The interface screenshots in `public/screens/` are frames of the Paperust PC simulator.
`tools/screens.py` remakes all of them: it builds `paperust-sim` in the firmware checkout next to
this repository (`../paperust`, or the path given as its argument), fills a card directory with a
generated sample book and the test books of `paperust-formats`, runs one headless script per screen
and writes 8-bit grayscale PNGs. It needs only Python 3 and the Rust toolchain of the firmware's
dev shell:

```sh
cd ../paperust && nix develop -c python3 ../paperust-site/tools/screens.py
```

## Keeping docs in sync

The site describes the code of every Paperust repository. When behaviour, features, commands,
supported devices or the public API of a repository change, update its README and the site pages
listed here in the same change set (see `AGENTS.md` in every repository).

| Repository                                                                            | Site pages                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `paperust` (firmware, simulator, `docs/PLAN.md`, `docs/TASKS.md`)                      | [Home](src/content/docs/index.mdx) (supported devices), [Roadmap](src/content/docs/roadmap.md), [Features](src/content/docs/features.md), [Compared with other firmwares](src/content/docs/differences.md), all of `guides/`, [Building](src/content/docs/developers/building.md), [Simulator](src/content/docs/developers/simulator.md), [Verification](src/content/docs/developers/verification.md), the screenshots                                                         |
| `paperust` `docs/NAVIGATION.md`, `docs/ui/`                                           | all of `interface/` (`docs/ui/research.md` and [interface/research.md](src/content/docs/interface/research.md) carry the same content)                                                                                                                                                                                                                                                                                                                                         |
| `paperust` `crates/paperust-app`                                                      | [Settings](src/content/docs/guides/settings.md), [Switching from PapyriX](src/content/docs/guides/migrating.md), [Screen map](src/content/docs/interface/screen-map.md), [Architecture](src/content/docs/developers/architecture.md) (the application, data on the card), [Verification](src/content/docs/developers/verification.md) (frozen PapyriX settings files), the screenshots                                                                                                           |
| `paperust` `crates/paperust-runtime`                                                  | [Architecture](src/content/docs/developers/architecture.md) (repositories, the loop)                                                                                                                                                                                                                                                                                                                                                                                           |
| `paperust` `crates/paperust-ui`                                                       | [Screen map](src/content/docs/interface/screen-map.md), [Architecture](src/content/docs/developers/architecture.md), [Verification](src/content/docs/developers/verification.md) (frozen UI goldens)                                                                                                                                                                                                                                                                           |
| `paperust` `crates/paperust-gfx`                                                      | [Architecture](src/content/docs/developers/architecture.md) (reading pipeline), [Verification](src/content/docs/developers/verification.md) (frozen goldens, fuzz targets)                                                                                                                                                                                                                                                                                                     |
| `paperust` `crates/paperust-hal`                                                      | [Architecture](src/content/docs/developers/architecture.md) (repositories, reading pipeline)                                                                                                                                                                                                                                                                                                                                                                                   |
| `paperust` `crates/paperust-platform`                                                 | [Home](src/content/docs/index.mdx) (supported devices), [Installing](src/content/docs/guides/installing.md) (image checks), [Front light](src/content/docs/guides/front-light.md), [Clock](src/content/docs/guides/clock.md), [Architecture](src/content/docs/developers/architecture.md), [Verification](src/content/docs/developers/verification.md) (fuzz target)                                                                                                                      |
| `paperust` `crates/paperust-builtin-fonts`                                            | [Features](src/content/docs/features.md) (Text), [Settings](src/content/docs/guides/settings.md) (fonts), [Verification](src/content/docs/developers/verification.md) (frozen fonts)                                                                                                                                                                                                                                                                                           |
| `paperust` `crates/paperust-web`                                                      | [Features](src/content/docs/features.md) (Network), [Wi-Fi and file transfer](src/content/docs/guides/wifi-file-transfer.md), [Simulator](src/content/docs/developers/simulator.md) (network), [Verification](src/content/docs/developers/verification.md) (fuzzing)                                                                                                                                                                                                           |
| `paperust` `crates/paperust-remote`                                                   | [Remote image](src/content/docs/guides/remote.md), [Architecture](src/content/docs/developers/architecture.md) (repositories, the loop), [Simulator](src/content/docs/developers/simulator.md) (the remote image), [Verification](src/content/docs/developers/verification.md) (remote tests, fuzz targets)                                                                                                                                                                                   |
| `paperust-formats`                                                                    | [Features](src/content/docs/features.md) (Reading), [Compared with other firmwares](src/content/docs/differences.md) (book formats), [Verification](src/content/docs/developers/verification.md) (oracle, hostile books, fuzz targets); its test books feed the screenshots                                                                                                                                                                                                    |
| `paperust-doc`                                                                        | [Features](src/content/docs/features.md) (Reading), [Architecture](src/content/docs/developers/architecture.md) (repositories, reading pipeline)                                                                                                                                                                                                                                                                                                                               |
| `paperust-layout`                                                                     | [Features](src/content/docs/features.md) (Reading), [Compared with other firmwares](src/content/docs/differences.md) (layout), [Architecture](src/content/docs/developers/architecture.md) (reading pipeline), [Verification](src/content/docs/developers/verification.md) (snapshots)                                                                                                                                                                                         |
| `paperust-hyphen`                                                                     | [Features](src/content/docs/features.md) (Text), [Settings](src/content/docs/guides/settings.md), [Hyphenation patterns](src/content/docs/guides/hyphenation.md) (pattern files, converter, licences), [Verification](src/content/docs/developers/verification.md) (hyphenation oracle, pattern files, fuzz target)                                                                                                                                                            |
| `paperust-fonts`                                                                      | [Features](src/content/docs/features.md) (Text), [Settings](src/content/docs/guides/settings.md) (fonts)                                                                                                                                                                                                                                                                                                                                                                       |
| `paperust-text`                                                                       | [Features](src/content/docs/features.md) (Text), [Verification](src/content/docs/developers/verification.md) (NFC and shaping oracle)                                                                                                                                                                                                                                                                                                                                          |
| `paperust-epd`                                                                        | [Home](src/content/docs/index.mdx) (supported devices), [Architecture](src/content/docs/developers/architecture.md) (principles, reading pipeline), [Verification](src/content/docs/developers/verification.md) (panel oracle)                                                                                                                                                                                                                                                 |
| `paperust-drivers`                                                                    | [Features](src/content/docs/features.md) (Power and clock), [Clock](src/content/docs/guides/clock.md) (clock chips), [Architecture](src/content/docs/developers/architecture.md) (repositories), [Verification](src/content/docs/developers/verification.md) (BQ27220 capacity writes)                                                                                                                                                                                         |
| `paperust-image`                                                                      | [Features](src/content/docs/features.md) (Images), [Compared with other firmwares](src/content/docs/differences.md) (Images), [Architecture](src/content/docs/developers/architecture.md) (memory), [Verification](src/content/docs/developers/verification.md), [License](src/content/docs/license.md) (third-party code)                                                                                                                                                     |
| `paperust` `docs/RELEASE.md`, `partitions.csv`, `tools/otadata.py`                     | [Install from the browser](src/content/docs/install.mdx), [Installing](src/content/docs/guides/installing.md), `src/installer/`, `public/install/` |
| `paperust-net`                                                                        | [Features](src/content/docs/features.md) (Network), [Wi-Fi and file transfer](src/content/docs/guides/wifi-file-transfer.md), [Calibre](src/content/docs/guides/calibre.md), [LocalSend](src/content/docs/guides/localsend.md), [Printing](src/content/docs/guides/printing.md), [Clock](src/content/docs/guides/clock.md) (time sync), [Simulator](src/content/docs/developers/simulator.md) (network), [Verification](src/content/docs/developers/verification.md) (fuzzing) |
| `paperust-site`                                                                       | this README                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| any repository added, renamed or removed                                              | [Architecture](src/content/docs/developers/architecture.md) (Repositories), [Building](src/content/docs/developers/building.md) (Library repositories), the README of `paperust`, `tools/siblings/config.toml` of `paperust` the CI of every repository and the page of the organization (`profile/README.md` of [paperust/.github](https://github.com/paperust/.github))                                                                                                                                                                                                                    |

The one-line description of each repository is written once and used three times: as the first
line of its README, in the Repositories table of
[developers/architecture.md](src/content/docs/developers/architecture.md) and in the repository
map of the `paperust` README. The roadmap follows `docs/PLAN.md` (section 8) and the table in
`docs/TASKS.md`: mark an item done only when the task is done, and drop "(not yet verified on a
device)" only after a check on hardware is recorded in the plan.

### The sync check

`tools/check-sync.py` (Python 3, standard library only) checks, with every repository checked out
next to this one and after a build:

- every repository in the Repositories table of the architecture page is a sibling checkout, and
  the first line of its README (after the title, without the final period) is the description on
  the site;
- the repository map of the `paperust` README has the same repositories and descriptions;
- the sync table above names every repository and links only pages that exist;
- every repository the Features page links to is in the Repositories table and checked out;
- every absolute link to the site in a README resolves to a page or a file in `dist/`, and to a
  heading id when it has a `#fragment`;
- every repository has `AGENTS.md` and a `CLAUDE.md` that contains only `@AGENTS.md`.

```sh
nix develop -c just build && nix develop -c just check-sync   # or: python3 tools/check-sync.py [ROOT]
```

It prints one line per problem and exits with status 1 if there is any. It is not part of CI: the
deploy workflow checks out only this repository.

## License

Licensed under either of Apache License, Version 2.0 or MIT license at your option
(`MIT OR Apache-2.0`, see `package.json`). The [License](src/content/docs/license.md) page covers
Paperust and the code derived from PapyriX.
