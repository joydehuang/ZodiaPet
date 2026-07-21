import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zodiapet.com";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/discover", "/create"],
      disallow: ["/api/", "/memory/", "/memories", "/companion"],
    },
    sitemap: `${siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
