import type { NextConfig } from "next";

/** The iPhone app ships the screens as static files. Its AI routes stay on the server. */
const forApp = process.env.BUILD_TARGET === "app";

const nextConfig: NextConfig = {
  ...(forApp && { output: "export", pageExtensions: ["tsx"] }),
  // Next can't combine these two with a static export yet.
  cacheComponents: !forApp,
  partialPrefetching: !forApp,
  // The repo root has a lockfile of its own, so say which folder is the app.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
