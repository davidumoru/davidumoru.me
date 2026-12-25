// @ts-check
import { defineConfig, fontProviders, envField } from "astro/config";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import rehypeExternalLinks from "rehype-external-links";
import { unified } from "@astrojs/markdown-remark";

import vercel from "@astrojs/vercel";
import interVariants from "./src/assets/fonts/inter/variants.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://davidumoru.me",
  prefetch: true,

  env: {
    schema: {
      TURSO_DATABASE_URL: envField.string({
        context: "server",
        access: "secret",
      }),
      TURSO_AUTH_TOKEN: envField.string({
        context: "server",
        access: "secret",
      }),
      SPOTIFY_CLIENT_ID: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      SPOTIFY_CLIENT_SECRET: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      SPOTIFY_REFRESH_TOKEN: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      BUTTONDOWN_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
      JEV_API_KEY: envField.string({
        context: "server",
        access: "secret",
        optional: true,
      }),
    },
  },

  devToolbar: {
    enabled: false,
  },

  fonts: [
    {
      provider: fontProviders.local(),
      name: "Inter",
      cssVariable: "--font-inter",
      options: {
        variants: interVariants,
      },
    },
    {
      provider: fontProviders.google(),
      name: "Instrument Serif",
      cssVariable: "--font-instrument-serif",
      weights: [400],
    },
    {
      provider: fontProviders.google(),
      name: "Geist Mono",
      cssVariable: "--font-geist-mono",
      weights: ["100 900"],
    },
    {
      provider: fontProviders.google(),
      name: "Mynerve",
      cssVariable: "--font-mynerve",
      weights: [400],
    },
  ],

  image: {
    domains: ["images-na.ssl-images-amazon.com", "m.media-amazon.com"],
  },

  markdown: {
    processor: unified({
      rehypePlugins: [
        [
          rehypeExternalLinks,
          {
            target: "_blank",
            rel: ["noopener"],
            content: { type: "text", value: " (opens in new tab)" },
            contentProperties: { className: ["sr-only"] },
          },
        ],
      ],
    }),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: "light-dark()",
      transformers: [
        {
          pre(node) {
            const title = this.options.meta?.__raw?.match(/title="([^"]+)"/);
            if (title) node.properties["data-title"] = title[1];
          },
        },
      ],
    },
  },

  trailingSlash: "never",
  integrations: [sitemap(), mdx(), react()],
  adapter: vercel(),
});
