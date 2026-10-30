/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js would 308 "/beads/" and "/id-photo/" to the no-slash form.
  // Relative CSS/JS in those static pages only resolve when the browser URL
  // keeps the trailing slash, so the default slash redirect is reimplemented
  // for every path except /beads/ and /id-photo/.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: "/:path((?!beads/|id-photo/).+)/",
        destination: "/:path",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/beads/", destination: "/beads/index.html" },
      { source: "/id-photo/", destination: "/id-photo/index.html" },
    ];
  },
};
export default nextConfig;
