import Link from "next/link";
import { PORTRAIT_PRODUCTS } from "@/lib/portrait-products";

export function PortraitLanding({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center gap-5 px-6 py-6">
        <Link href="/" className="mr-auto font-semibold">ZodiaPet</Link>
        <Link href="/royal-pet-portrait">Royal portraits</Link>
        <Link href="/pet-memorial-portrait">Memorial portraits</Link>
      </nav>
      <section className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-amber-800">Digital pet portraits</p>
        <h1 className="max-w-3xl font-serif text-5xl sm:text-7xl">{title}</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-700">{description}</p>
        <Link href={title === "Pet Memorial Portrait" ? "/?style=memorial#portrait-tool" : "/?style=royal#portrait-tool"} className="mt-6 inline-block rounded-xl bg-[#77541f] px-6 py-3 font-semibold text-white">Start with your photo</Link>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {Object.values(PORTRAIT_PRODUCTS).map((product) => (
            <article key={product.title} className="rounded-2xl border border-stone-300 p-6">
              <h2 className="font-serif text-2xl">{product.title}</h2>
              <p className="mt-2 font-semibold">${(product.priceCents / 100).toFixed(2)} USD · one-time</p>
              <p className="mt-3 text-stone-700">{product.imageCount} high-resolution digital portraits{product.print ? ", plus print-ready files for 8 × 10 inch prints at 300 DPI." : "."}</p>
            </article>
          ))}
        </div>
        <p className="mt-5 text-sm text-stone-600">Coming soon. No physical prints or frames are shipped.</p>
      </section>
    </main>
  );
}
