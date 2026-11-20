/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js would 308 "/beads/", "/id-photo/", "/resume/", and "/invite/"
  // to the no-slash form. Relative CSS/JS in those static pages only resolve
  // when the browser URL keeps the trailing slash, so the default slash
  // redirect is reimplemented for every path except those four.
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      { source: "/create", destination: "/discover", statusCode: 301 },
      {
        source: "/:path((?!beads/|id-photo/|resume/|invite/).+)/",
        destination: "/:path",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/beads/", destination: "/beads/index.html" },
      { source: "/id-photo/", destination: "/id-photo/index.html" },
      { source: "/resume/", destination: "/resume/index.html" },
      { source: "/invite/", destination: "/invite/index.html" },
    ];
  },
};
export default nextConfig;
