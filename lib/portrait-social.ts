export const portraitShareImage = {
  url: "/portrait-social.jpg",
  width: 1200,
  height: 630,
  alt: "Oil-painted golden retriever in a burgundy shawl against a dark olive backdrop",
};

export function portraitSocialMetadata(title: string, description: string, path: string) {
  return {
    openGraph: { title, description, url: path, siteName: "ZodiaPet", type: "website" as const, images: [portraitShareImage] },
    twitter: { card: "summary_large_image" as const, title, description, images: [portraitShareImage] },
  };
}
