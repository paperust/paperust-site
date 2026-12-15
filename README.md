# Paperust website

Documentation, features, roadmap and setup guides of [Paperust](https://github.com/paperust/paperust),
open-source e-reader firmware in Rust for Xteink devices. Built with Astro and Starlight as a
static site, served by Cloudflare Workers static assets at
https://paperust-site.paperust.workers.dev until a domain is chosen (TBD in `astro.config.mjs`).

Tools come from Nix only: Bun and `just` from `flake.nix`, Astro, Starlight and wrangler from
`package.json`.

```sh
nix develop -c just install   # bun install --frozen-lockfile
nix develop -c just dev       # local dev server
nix develop -c just check     # astro check + astro build -> dist/
nix develop -c just dry-run   # wrangler deploy --dry-run, publishes nothing
nix develop -c just deploy    # wrangler deploy (needs a Cloudflare login)
```

A push to `main` deploys the site from GitHub Actions (`.github/workflows/deploy.yaml`); pull
requests only build it. The workflow reads the repository secrets `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`.

Pages are Markdown/MDX in `src/content/docs/`; the sidebar order is in `astro.config.mjs`.

## Screenshots

The interface screenshots in `public/screens/` are frames of the Paperust PC simulator.
`tools/screens.py` remakes all of them: it builds `paperust-sim` in the firmware checkout next to
this repository (`../paperust`, or the path given as its argument), fills a card directory with a
generated sample book and the test books of `paperust-book`, runs one headless script per screen
and writes 8-bit grayscale PNGs. It needs only Python 3 and the Rust toolchain of the firmware's
dev shell:

```sh
cd ../paperust && nix develop -c python3 ../paperust-site/tools/screens.py
```

## Keeping docs in sync

The site describes the code of several repositories. When one of them changes, update the pages
it feeds:

| Repository                                                                                                           | Site pages                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `paperust` (firmware, simulator, `paperust-migrate`, `docs/PLAN.md`, `docs/TASKS.md`)                                | [Roadmap](src/content/docs/roadmap.md), [Features](src/content/docs/features.md), [Compared with other firmwares](src/content/docs/differences.md), all of `guides/`, `developers/building.md`, `developers/simulator.md`, `developers/verification.md`, the screenshots |
| `paperust` `docs/NAVIGATION.md`, `docs/ui/`                                                                          | all of `interface/` (`docs/ui/research.md` and `interface/research.md` carry the same content)                                                                                                                                                                                |
| `paperust-app` (now `crates/paperust-app`: `settings.rs`, `shell.rs`, `strings.rs`)                                  | `guides/settings.md`, `interface/screen-map.md`, the screenshots                                                                                                                                                                                                         |
| `paperust-platform`, `paperust-gfx`, `paperust-ui`                                                                   | `developers/architecture.md`                                                                                                                                                                                                                                             |
| `paperust-text`, `paperust-fonts`, `paperust-hyphen`, `paperust-layout`, `paperust-formats` (now in `paperust-book`) | Features (Reading), Compared with other firmwares (book formats), `developers/verification.md`                                                                                                                                                                           |
| `paperust-epd`                                                                                                       | the device table on the home page, `developers/verification.md`                                                                                                                                                                                                          |
| `paperust-image`                                                                                                     | Features (Images), Compared with other firmwares (Images)                                                                                                                                                                                                                |
| `paperust-net`                                                                                                       | `guides/wifi-file-transfer.md`, `guides/calibre.md`, `guides/localsend.md`, `guides/printing.md`, `guides/clock.md` (time sync)                                                                                                                                          |
| any repository added, renamed or removed                                                                             | `developers/architecture.md` (Repositories), the README of `paperust`                                                                                                                                                                                                    |

The READMEs of the repositories and these pages must agree on the feature list, the supported
devices, the build commands and the list of repositories. The roadmap follows `docs/PLAN.md`
(section 8) and the table in `docs/TASKS.md`: mark an item done only when the task is done, and
drop "(not yet verified on a device)" only after a check on hardware is recorded in the plan.
