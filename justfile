# Paperust website. Run the recipes inside `nix develop` (Node and just come from flake.nix;
# Astro, Starlight and wrangler from package.json).

default:
    @just --list

# Install the locked npm dependencies into node_modules.
install:
    npm ci

# Local dev server with live reload.
dev: _deps
    npx astro dev

# Static build into dist/.
build: _deps
    npx astro build

# Type and content check, then the build.
check: _deps
    npx astro check
    npx astro build

# Validate wrangler.jsonc against the build without publishing anything.
dry-run: build
    npx wrangler deploy --dry-run

# Publish dist/ to Cloudflare Workers static assets. Needs a Cloudflare login.
deploy: build
    npx wrangler deploy

_deps:
    @[ -d node_modules ] || npm ci
