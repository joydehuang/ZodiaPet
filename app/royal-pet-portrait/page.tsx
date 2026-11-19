import type { Metadata } from "next";
import { PortraitLanding } from "@/components/PortraitLanding";

const heading = "Royal Pet Portrait From Your Photo";
const description = "Turn a favorite photo of your dog or cat into three regal digital portraits inspired by old master paintings.";

export const metadata: Metadata = {
  title: { absolute: "Royal Pet Portrait From Your Photo — AI, Preview Free" },
  description: "Turn your dog or cat into a royal pet portrait in oil-painting style. Upload a photo, preview free, pay $9.9 once for HD. No subscription.",
  alternates: { canonical: "/royal-pet-portrait" },
};

export default function RoyalPetPortrait() {
  return <PortraitLanding title={heading} description={description} />;
}
