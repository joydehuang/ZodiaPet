import Link from "next/link";
import { Logo } from "@/components/logo";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  items?: string[];
};

export function LegalPage({
  eyebrow,
  title,
  introduction,
  sections,
}: {
  eyebrow: string;
  title: string;
  introduction: string;
  sections: LegalSection[];
}) {
  return (
    <main className="fantasy-world min-h-screen px-5 pb-20 sm:px-8">
      <nav className="relative z-20 mx-auto flex max-w-5xl items-center justify-between py-5">
        <Logo />
        <Link href="/" className="text-sm font-semibold text-white/55 transition hover:text-white">
          Back home
        </Link>
      </nav>

      <article className="memory-panel relative z-10 mx-auto mt-8 max-w-4xl px-6 py-10 sm:px-12 sm:py-14">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-gold">{eyebrow}</p>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-6xl">{title}</h1>
        <p className="mt-4 text-sm text-white/40">Last updated: July 28, 2026</p>
        <p className="mt-8 max-w-3xl text-base leading-8 text-white/65">{introduction}</p>

        <div className="mt-12 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-2xl font-bold text-white/90">{section.title}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph} className="mt-4 leading-8 text-white/58">{paragraph}</p>
              ))}
              {section.items ? (
                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-white/58 marker:text-brand-gold">
                  {section.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
