# Paperust website. Run the recipes inside `nix develop` (Bun and just come from flake.nix;
# Astro, Starlight and wrangler from package.json).

default:
    @just --list

# Install the locked dependencies (bun.lock) into node_modules.
install:
    bun install --frozen-lockfile

# Local dev server with live reload.
dev: _deps
    bun --bun astro dev

# Static build into dist/.
build: _deps
    bun --bun astro build

# The tests of the web installer, the type and content check, then the build.
check: _deps
    bun test src
    bun --bun astro check
    bun --bun astro build

# Validate wrangler.jsonc against the build without publishing anything.
dry-run: build
    bun --bun wrangler deploy --dry-run

# Publish dist/ to Cloudflare Workers static assets. Needs a Cloudflare login.
deploy: build
    bun --bun wrangler deploy

_deps:
    @[ -d node_modules ] || bun install --frozen-lockfile

# Check that the READMEs of the sibling checkouts and the site agree (tools/check-sync.py).
# Needs every repository checked out next to this one; run after `just build`.
check-sync:
    python3 tools/check-sync.py
