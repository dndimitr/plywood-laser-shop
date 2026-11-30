import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "capi-param-builder-nodejs",
    "meta-capi-param-builder-clientjs",
  ],
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "public.blob.vercel-storage.com",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/idei", destination: "/blog", permanent: true },
      { source: "/idei/:slug", destination: "/blog/:slug", permanent: true },
      {
        source: "/",
        has: [{ type: "host", value: "www.studiobreza.eu" }],
        destination: "https://studiobreza.eu/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.studiobreza.eu" }],
        destination: "https://studiobreza.eu/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      // Serve XML at the trailing-slash URL so GSC cache-bust submits don't 308.
      { source: "/sitemap.xml/", destination: "/sitemap.xml" },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // llms.txt discovery for ChatGPT / AI agents (llmstxt.org v2)
          {
            key: "Link",
            value: '</llms.txt>; rel="describedby"',
          },
        ],
      },
      {
        source: "/llms.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Content-Type",
            value: "application/xml; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/sitemap.txt",
        headers: [
          { key: "Content-Type", value: "text/plain; charset=utf-8" },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, must-revalidate",
          },
        ],
      },
      {
        source: "/robots.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
