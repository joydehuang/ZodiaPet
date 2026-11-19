import type { Metadata } from "next";
import { PortraitLanding } from "@/components/PortraitLanding";

const heading = "Pet Memorial Portrait";
const description = "Remember a beloved dog or cat with a gentle digital portrait from a favorite photo—a personal pet memorial gift or keepsake.";

export const metadata: Metadata = {
  title: { absolute: "Pet Memorial Portrait — A Gentle Keepsake From Your Photo" },
  description: "A soft painterly memorial portrait of the pet you love or lost. Upload a photo, preview free, from $9.9, print-ready files for a frame or album.",
  alternates: { canonical: "/pet-memorial-portrait" },
};

export default function PetMemorialPortrait() {
  return <PortraitLanding title={heading} description={description} />;
}
