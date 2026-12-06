import type { NextConfig } from "next";

const cdn = process.env.NEXT_PUBLIC_CDN_URL;
if (!cdn) {
  throw new Error("NEXT_PUBLIC_CDN_URL is not defined");
}
const r2 = new URL(cdn);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.0.0.*", "localhost"],
  headers: async () => [
    { source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
  ],
  images: {
    remotePatterns: [
      {
        protocol: r2.protocol.replace(":", "") as "http" | "https",
        hostname: r2.hostname,
      },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 14,
    unoptimized: true,
  },
};

export default nextConfig;
