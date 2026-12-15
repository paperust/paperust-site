{
  description = "Paperust website: Astro + Starlight, static output for Cloudflare Workers static assets";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "aarch64-darwin" "x86_64-darwin" "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in {
      devShells = forAll (pkgs: {
        default = pkgs.mkShell {
          # Bun runs Astro, Starlight and wrangler (devDependencies in package.json), installed
          # into node_modules by `bun install` from bun.lock. No Node.
          packages = with pkgs; [ bun just ];
          # wrangler: no usage metrics from local dry runs.
          WRANGLER_SEND_METRICS = "false";
          ASTRO_TELEMETRY_DISABLED = "1";
        };
      });
    };
}
