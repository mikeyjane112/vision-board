import type { NextConfig } from "next";
/** Local-first: one static export serves web/PWA and the Capacitor Android app.
 *  Security headers for static hosting live in public/_headers (Netlify) and
 *  vercel.json (Vercel), since output:"export" cannot set them itself. */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
