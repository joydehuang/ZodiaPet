import { PortraitLanding, portraitLandingMetadata } from "@/components/PortraitLanding";

export const metadata = portraitLandingMetadata("royal");

export default function RoyalPetPortrait() {
  return <PortraitLanding style="royal" />;
}
