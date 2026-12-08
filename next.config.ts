import type { NextConfig } from "next";

// The backend the portal talks to. Override in .env.local, e.g. API_URL=http://localhost:4000
const API_URL = process.env.API_URL ?? "https://talentcona-backend.onrender.com";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  // The browser only ever talks to this app's own origin; Next proxies to the
  // backend. Called directly, the refresh cookie would be a third-party cookie,
  // which Safari and incognito Chrome block.
  // /auth/* keeps its path because the cookie is scoped to Path=/auth/refresh.
  // Next re-adds the icon <link>s on every page change and serves them with
  // max-age=0 and no ETag, so the browser downloaded them again on each click.
  // The links carry a content hash (?favicon.<hash>), so a changed icon gets a
  // new URL anyway; a day's cache is safe.
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return ["/favicon.ico", "/icon.png", "/apple-icon.png"].map((source) => ({ source, headers: cache }));
  },
  async rewrites() {
    return [
      { source: "/auth/:path*", destination: `${API_URL}/auth/:path*` },
      { source: "/api/:path*", destination: `${API_URL}/:path*` },
    ];
  },
};

export default nextConfig;
