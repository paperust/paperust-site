// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

const REPO = "https://github.com/paperust/paperust";

// The address of the site, for the sitemap and the canonical URLs; SITE_URL overrides it.
const SITE = process.env.SITE_URL || "https://paperust.com";

export default defineConfig({
  site: SITE,
  output: "static",
  trailingSlash: "ignore",
  integrations: [
    starlight({
      title: "Paperust",
      description:
        "Paperust: open-source e-reader firmware in Rust for the Xteink X4 Pro (ESP32-S3) and X3/X4 (ESP32-C3).",
      logo: { src: "./src/assets/logo.svg", alt: "" },
      favicon: "/favicon.svg",
      social: [
        { icon: "github", label: "GitHub", href: REPO },
        { icon: "email", label: "Email", href: "mailto:contact@paperust.com" },
      ],
      lastUpdated: false,
      pagination: true,
      customCss: ["./src/styles/custom.css"],
      sidebar: [
        {
          label: "Overview",
          items: [
            { label: "Home", link: "/" },
            { slug: "roadmap" },
            { slug: "features" },
            { slug: "differences" },
            { slug: "related" },
          ],
        },
        {
          label: "Guides",
          items: [
            { slug: "install" },
            { slug: "guides/installing", label: "Installing and updating" },
            { slug: "guides/migrating" },
            { slug: "guides/wifi-file-transfer" },
            { slug: "guides/calibre" },
            { slug: "guides/localsend" },
            { slug: "guides/printing" },
            { slug: "guides/catalogs" },
            { slug: "guides/clock" },
            { slug: "guides/front-light" },
            { slug: "guides/auto-sleep" },
            { slug: "guides/settings" },
            { slug: "guides/hyphenation" },
            { slug: "guides/remote" },
          ],
        },
        {
          label: "Interface",
          items: [
            { slug: "interface" },
            { slug: "interface/screen-map" },
            { slug: "interface/research" },
            { slug: "interface/touch" },
            { slug: "interface/buttons" },
            { slug: "interface/three-buttons" },
          ],
        },
        {
          label: "Developers",
          items: [
            { slug: "developers/building" },
            { slug: "developers/simulator" },
            { slug: "developers/architecture" },
            { slug: "developers/verification" },
          ],
        },
        { slug: "license" },
      ],
    }),
  ],
});
