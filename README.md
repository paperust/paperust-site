# Paperust website

Documentation, features and setup guides of [Paperust](https://github.com/paperust/paperust), a Rust
port of the PapyriX e-reader firmware. Built with Astro and Starlight as a static site, served by
Cloudflare Workers static assets at https://paperust-site.paperust.workers.dev until a domain is
chosen (TBD in `astro.config.mjs`).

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
Facts come from the Paperust repository (`docs/PLAN.md`, `docs/NAVIGATION.md`, the `justfile`,
`crates/paperust-app/src/settings.rs`) and from the PapyriX documentation.
