import type { NextConfig } from "next";

// The domain used to run a WordPress site. Google still has some of its
// URLs (e.g. /en/category/blog/) and sends people to them. Without
// redirects those land on 404s, which wastes the trust those old pages
// built up. These send every old pattern to the closest new page.
const oldWordPress = [
  { source: "/category/:path*", destination: "/guides" },
  { source: "/en/category/:path*", destination: "/en/guides" },
  { source: "/blog/:path*", destination: "/guides" },
  { source: "/en/blog/:path*", destination: "/en/guides" },
  { source: "/tag/:path*", destination: "/guides" },
  { source: "/en/tag/:path*", destination: "/en/guides" },
  { source: "/author/:path*", destination: "/about" },
  { source: "/en/author/:path*", destination: "/en/about" },
  { source: "/:year(\\d{4})/:month(\\d{2})/:slug*", destination: "/guides" },
  { source: "/en/:year(\\d{4})/:month(\\d{2})/:slug*", destination: "/en/guides" },
  { source: "/about-us", destination: "/about" },
  { source: "/en/about-us", destination: "/en/about" },
  { source: "/contact", destination: "/consultation" },
  { source: "/contact-us", destination: "/consultation" },
  { source: "/en/contact", destination: "/en/consultation" },
  { source: "/en/contact-us", destination: "/en/consultation" },
  { source: "/home", destination: "/" },
  { source: "/en/home", destination: "/en" },
  { source: "/ar", destination: "/" },
  { source: "/ar/:path*", destination: "/:path*" },
  { source: "/wp-content/:path*", destination: "/" },
  { source: "/wp-admin/:path*", destination: "/" },
  { source: "/wp-login.php", destination: "/" },
  { source: "/feed", destination: "/guides" },
  { source: "/en/feed", destination: "/en/guides" },
];

const nextConfig: NextConfig = {
  // The Pilot Plan PDF reads its fonts and logo from disk at runtime;
  // make sure Vercel ships them with every function that renders it.
  outputFileTracingIncludes: {
    "/*": ["./lib/pdf/fonts/**", "./lib/pdf/assets/**"],
    "/**/*": ["./lib/pdf/fonts/**", "./lib/pdf/assets/**"],
  },
  // react-pdf ships native-ish ESM that shouldn't be bundled.
  serverExternalPackages: ["@react-pdf/renderer"],
  // Photo uploads for the PDF library are resized in the browser first, then sent one at a time.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  async redirects() {
    return oldWordPress.map((r) => ({ ...r, permanent: true }));
  },
};

export default nextConfig;
