import { PortraitLanding, portraitLandingMetadata } from "@/components/PortraitLanding";

export const metadata = portraitLandingMetadata("memorial");

export default function PetMemorialPortrait() {
  return <PortraitLanding style="memorial" />;
}
