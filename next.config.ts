import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site: build to plain files in `out/` for Cloudflare.
  // (Cache Components and Partial Prefetching are not supported with static export.)
  output: "export",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
