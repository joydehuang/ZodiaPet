import type { Metadata } from "next";
import { ArrowRight, Camera, Eye, Sparkles, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { MagicButton } from "@/components/MagicButton";
import { FeatureCard } from "@/components/FeatureCard";
import { ARIA_MEMORY_FUNNEL } from "@/components/home/offer";
import { PortraitHome } from "@/components/PortraitHome";
import { portraitLiveCheckoutRequested, portraitLivePayments, portraitTestPayments } from "@/lib/portrait-test-payments";
import { portraitCreditsEnabled } from "@/lib/portrait-credit-ledger";
import { portraitPhotoCheckRequired } from "@/lib/image/portrait-photo-proof";
import { portraitSocialMetadata } from "@/lib/portrait-social";

const description = `Create an AI memory photo with Aria, the star dragon. Preview it, then pay ${ARIA_MEMORY_FUNNEL.priceLabel} once for the HD image. No subscription.`;
const portraitTitle = "AI Pet Portraits From Your Photo — Royal & Memorial";
const portraitDescription = "Turn a favorite photo into a painterly dog or cat portrait. Try a free watermarked preview, then choose a one-time HD or print-ready pack from $9.90.";
const ariaTitle = "ZodiaPet — An AI memory photo with Aria";

const portraitEnabled = process.env.PORTRAIT_PREVIEW_ENABLED === "true" &&
  process.env.PORTRAIT_HOME_ENABLED !== "false";

export const metadata: Metadata = portraitEnabled ? {
  title: { absolute: portraitTitle },
  description: portraitDescription,
  alternates: { canonical: "/" },
  ...portraitSocialMetadata(portraitTitle, portraitDescription, "/"),
} : {
  title: { absolute: ariaTitle },
  description,
  alternates: { canonical: "/" },
  ...portraitSocialMetadata(ariaTitle, description, "/"),
};

export default function Home() {
  if (portraitEnabled) {
    const liveCheckout = Boolean(portraitLivePayments());
    const testCheckout = !portraitLiveCheckoutRequested() && Boolean(portraitTestPayments());
    return <PortraitHome previewEnabled testCheckout={testCheckout} liveCheckout={liveCheckout}
      creditsEnabled={portraitCreditsEnabled()} photoCheckRequired={portraitPhotoCheckRequired()} />;
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <Hero />

      <section id="how-it-works" className="relative mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[.24em] text-brand-gold">
            How it works
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold sm:text-5xl">
            Create, preview, then pay once
          </h2>
          <p className="mt-4 leading-7 text-white/50">
            One memory photo with Aria. One HD unlock. Nothing else to buy.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <FeatureCard
            index={0}
            icon={<Camera size={22} />}
            title="1. Create"
            description="Add a photo and pick a scene. Aria, the star dragon, joins you in the picture."
          />
          <FeatureCard
            index={1}
            icon={<Eye size={22} />}
            title="2. Preview"
            description="See the memory before you pay. The preview is watermarked, so you know what you are unlocking."
          />
          <FeatureCard
            index={2}
            icon={<Sparkles size={22} />}
            title="3. Pay once for HD"
            description={`${ARIA_MEMORY_FUNNEL.priceLabel} unlocks the clean high-resolution image. One payment. No subscription.`}
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="memory-panel relative grid items-center gap-12 overflow-hidden px-7 py-12 sm:px-12 lg:grid-cols-[1fr_.8fr] lg:px-16">
          <div>
            <div className="magic-pill"><Camera size={14} /> What you get</div>
            <h2 className="mt-6 font-display text-4xl font-bold sm:text-5xl">
              You and Aria, in one <span className="magic-text">HD photo.</span>
            </h2>
            <ul className="mt-6 max-w-lg space-y-3 text-base leading-7 text-white/70">
              <li>An AI memory photo of you with Aria, your star dragon companion.</li>
              <li>A preview you can see before checkout.</li>
              <li>
                The HD image after a single {ARIA_MEMORY_FUNNEL.priceLabel} payment.
                No watermark. No subscription.
              </li>
            </ul>
            <MagicButton href={ARIA_MEMORY_FUNNEL.startHref} className="mt-8">
              {ARIA_MEMORY_FUNNEL.cta} <ArrowRight size={17} />
            </MagicButton>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[2rem] border border-brand-gold/15 bg-gradient-to-br from-brand-purple/25 to-brand-cosmic">
            <img
              src="/pets/aria/aria-happy.png"
              alt="Aria, the star dragon companion, ready for a memory photo"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/80 to-transparent" />
            <p className="absolute bottom-5 left-5 right-5 text-sm font-bold">
              Preview first. HD is {ARIA_MEMORY_FUNNEL.priceLabel}, once.
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-24 text-center">
        <Star className="mx-auto text-brand-gold" />
        <h2 className="mt-5 font-display text-4xl font-bold">Start your Aria memory</h2>
        <p className="mx-auto mt-3 max-w-md text-white/50">
          Create the photo, see the preview, then pay once for the HD image.
        </p>
        <MagicButton href={ARIA_MEMORY_FUNNEL.startHref} className="mt-8">
          {ARIA_MEMORY_FUNNEL.cta} <ArrowRight size={18} />
        </MagicButton>
      </section>
    </main>
  );
}
