import type { NextConfig } from "next";

/** The iPhone app ships the screens as static files. Its AI routes stay on the server. */
const forApp = process.env.BUILD_TARGET === "app";
/** The AI server is the other half: the AI routes and no screens, so the app itself isn't on show. */
const forServer = process.env.BUILD_TARGET === "server";

/** Version 1 leaves out the People list, pots and prices, whose screens are `page.people.tsx`. See src/lib/edition.ts. */
const people = process.env.NEXT_PUBLIC_PEOPLE === "1" ? ["people.tsx"] : [];

const nextConfig: NextConfig = {
  pageExtensions: forServer ? ["ts"] : [...people, "tsx", ...(forApp ? [] : ["ts"])],
  ...(forApp && { output: "export" }),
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
