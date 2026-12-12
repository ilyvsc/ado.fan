import type { NextConfig } from "next";

const cdn = process.env.NEXT_PUBLIC_CDN_URL;
if (!cdn) {
  throw new Error("NEXT_PUBLIC_CDN_URL is not defined");
}
const r2 = new URL(cdn);
if (r2.protocol !== "http:" && r2.protocol !== "https:") {
  throw new Error("NEXT_PUBLIC_CDN_URL must use http or https");
}
const r2Protocol = r2.protocol === "http:" ? "http" : "https";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["10.0.0.*", "localhost"],
  headers: async () => [
    { source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
  ],
  redirects: async () => [{ source: "/", destination: "/admin", permanent: false }],
  images: {
    remotePatterns: [
      {
        protocol: r2Protocol,
        hostname: r2.hostname,
      },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 14,
    unoptimized: true,
  },
};

export default nextConfig;
