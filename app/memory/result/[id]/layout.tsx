import type { Metadata } from "next";
import { getImageFormat } from "@/lib/image/image-formats";
import { getMemory } from "@/lib/memories/repository";
import { canAccessMemoryOriginal } from "@/lib/memories/access";

type Props = {
  children: React.ReactNode;
  params: { id: string };
};

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const memory = await getMemory(params.id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const canonical = siteUrl ? `${siteUrl}/memory/result/${params.id}` : undefined;
  const rawImage = memory
    ? canAccessMemoryOriginal(memory)
      ? `/api/memories/${encodeURIComponent(memory.id)}/original`
      : memory.preview_image_url
    : undefined;
  const image = rawImage
    ? /^https?:\/\//.test(rawImage)
      ? rawImage
      : siteUrl
        ? new URL(rawImage, siteUrl).toString()
        : undefined
    : undefined;
  const petName = memory?.pet_name || "my cosmic companion";
  const outputFormat = getImageFormat(memory?.format);
  const title = `A magical memory with ${petName} | ZodiaPet`;
  const description = `See the magical AI memory I created with ${petName}, my personal ZodiaPet companion.`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: canonical ? { canonical } : undefined,
    openGraph: {
      title,
      description,
      type: "website",
      url: canonical,
      siteName: "ZodiaPet",
      images: image
        ? [{
            url: image,
            width: outputFormat.width,
            height: outputFormat.height,
            alt: `A magical memory with ${petName}`,
          }]
        : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default function MemoryResultLayout({ children }: Props) {
  return children;
}
