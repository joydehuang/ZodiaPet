import Link from "next/link";
import type { Metadata } from "next";
import { PORTRAIT_PRODUCTS } from "@/lib/portrait-products";
import { portraitLivePayments } from "@/lib/portrait-test-payments";
import { portraitLandingContent, type PortraitLandingStyle } from "@/lib/portrait-landing-content";
import { portraitShareImage, portraitSocialMetadata } from "@/lib/portrait-social";

export function portraitLandingMetadata(style: PortraitLandingStyle): Metadata {
  const { metaTitle, description } = portraitLandingContent[style];
  const path = style === "royal" ? "/royal-pet-portrait" : "/pet-memorial-portrait";
  return {
    title: { absolute: metaTitle }, description,
    alternates: { canonical: path },
    ...portraitSocialMetadata(metaTitle, description, path),
  };
}

export function PortraitLanding({ style }: { style: PortraitLandingStyle }) {
  const { title, description, intro, sections, samples, faq } = portraitLandingContent[style];
  const path = style === "royal" ? "/royal-pet-portrait" : "/pet-memorial-portrait";
  const canonical = new URL(path, process.env.NEXT_PUBLIC_SITE_URL || "https://zodiapet.com").toString();
  const structured = {
    "@context": "https://schema.org",
    "@graph": [{
      "@type": "Product",
      "@id": `${canonical}#portrait`,
      name: title,
      description,
      image: new URL(portraitShareImage.url, canonical).toString(),
      brand: { "@type": "Brand", name: "ZodiaPet" },
      offers: Object.values(PORTRAIT_PRODUCTS).map((product) => ({
        "@type": "Offer", name: product.title, price: (product.priceCents / 100).toFixed(2),
        priceCurrency: product.currency, availability: portraitLivePayments() ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: canonical,
      })),
    }, {
      "@type": "FAQPage",
      mainEntity: faq.map(([name, text]) => ({
        "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
      })),
    }],
  };
  const startHref = `/?style=${style}#portrait-tool`;

  return (
    <main className="min-h-screen bg-[#fbf7ee] text-[#39291d]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-5 px-6 py-6">
        <Link href="/" className="mr-auto font-semibold">ZodiaPet</Link>
        <Link href="/royal-pet-portrait">Royal portraits</Link>
        <Link href="/pet-memorial-portrait">Memorial portraits</Link>
        <Link href="/discover">Discover</Link>
      </nav>
      <div className="mx-auto max-w-5xl space-y-14 px-6 pb-20 pt-10">
        <header className="max-w-3xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-amber-800">Digital pet portraits</p>
          <h1 className="font-serif text-5xl sm:text-7xl">{title}</h1>
          <p className="mt-6 text-lg leading-relaxed">{intro}</p>
          <Link href={startHref} className="mt-6 inline-block rounded-xl bg-[#77541f] px-6 py-3 font-semibold text-white">Start with your photo</Link>
        </header>
        <section aria-labelledby="portrait-examples-heading">
          <h2 id="portrait-examples-heading" className="mb-4 font-serif text-3xl">Portrait examples</h2>
          <p className="mb-4 text-sm text-stone-700">Illustrative AI artwork, not customer orders.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {samples.map(({ index, alt }) => (
              <figure key={index} className="overflow-hidden rounded-xl border border-stone-300 bg-white">
                <img src={`/portrait-example-${index + 1}.webp`} alt={alt} loading="lazy" width={440} height={440}
                  className="aspect-square w-full object-cover" />
                <figcaption className="p-3 text-sm">{alt}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        {sections.map(({ title, paragraphs }) => (
          <section key={title} className="max-w-3xl">
            <h2 className="font-serif text-3xl">{title}</h2>
            {paragraphs.map((paragraph) => <p key={paragraph} className="mt-4 leading-relaxed">{paragraph}</p>)}
          </section>
        ))}
        <section>
          <h2 className="mb-4 font-serif text-3xl">Digital portrait packs</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.values(PORTRAIT_PRODUCTS).map((product) => (
              <article key={product.title} className="rounded-xl border border-stone-300 p-5">
                <h3 className="font-serif text-xl">{product.title}</h3>
                <p className="mt-2 font-semibold">${(product.priceCents / 100).toFixed(2)} USD · one-time</p>
              </article>
            ))}
          </div>
          <p className="mt-3 text-sm text-stone-700">Digital delivery. One-time payment, no subscription.</p>
        </section>
        <section className="max-w-3xl">
          <h2 className="mb-4 font-serif text-3xl">Frequently asked questions</h2>
          {faq.map(([question, answer]) => (
            <details key={question} className="border-b border-stone-300 py-4">
              <summary className="cursor-pointer font-medium">{question}</summary>
              <p className="mt-3 leading-relaxed">{answer}</p>
            </details>
          ))}
          <p className="mt-4 text-sm"><Link className="underline" href="/privacy">Privacy policy</Link> · <Link className="underline" href="/terms">Terms of service</Link></p>
        </section>
      </div>
    </main>
  );
}
