/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js would 308 "/beads/" to "/beads". Relative CSS/JS in the static
  // page only resolve when the browser URL keeps the trailing slash, so the
  // default slash redirect is reimplemented for every path except /beads/.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: "/:path((?!beads/).+)/",
        destination: "/:path",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [{ source: "/beads/", destination: "/beads/index.html" }];
  },
};
export default nextConfig;
