import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://zodiapet.com"
  ).replace(/\/$/, "");
  return ["", "/royal-pet-portrait", "/pet-memorial-portrait", "/discover", "/privacy", "/terms"]
    .map((path) => ({ url: `${siteUrl}${path}` }));
}
