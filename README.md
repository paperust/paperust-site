# Paperust website

Documentation, features and setup guides of [Paperust](https://github.com/paperust/paperust), a Rust
port of the PapyriX e-reader firmware. Built with Astro and Starlight as a static site, served by
Cloudflare Workers static assets. The site domain is not decided yet (TBD in `astro.config.mjs`).

Tools come from Nix only: Node and `just` from `flake.nix`, Astro, Starlight and wrangler from
`package.json`.

```sh
nix develop -c just install   # npm ci
nix develop -c just dev       # local dev server
nix develop -c just check     # astro check + astro build -> dist/
nix develop -c just dry-run   # wrangler deploy --dry-run, publishes nothing
nix develop -c just deploy    # wrangler deploy (needs a Cloudflare login)
```

Pages are Markdown/MDX in `src/content/docs/`; the sidebar order is in `astro.config.mjs`.
Facts come from the Paperust repository (`docs/PLAN.md`, `docs/NAVIGATION.md`, the `justfile`,
`crates/paperust-app/src/settings.rs`) and from the PapyriX documentation.
