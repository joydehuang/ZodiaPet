import Link from "next/link";

export function LegalFooter() {
  return (
    <footer className="relative z-20 border-t border-white/[.08] bg-brand-cosmic/60 px-5 py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center text-xs text-white/40 sm:flex-row sm:text-left">
        <Link href="/" className="font-display text-sm font-bold text-white/75">
          ZodiaPet
        </Link>
        <p>Made with stardust for magical bonds everywhere.</p>
        <nav aria-label="Legal and support" className="flex flex-wrap items-center justify-center gap-5">
          <Link className="transition hover:text-brand-gold" href="/privacy">
            Privacy Policy
          </Link>
          <Link className="transition hover:text-brand-gold" href="/terms">
            Terms of Service
          </Link>
          <a
            className="transition hover:text-brand-gold"
            href="mailto:joydehuang@gmail.com"
          >
            joydehuang@gmail.com
          </a>
        </nav>
        <p>© 2026 ZodiaPet</p>
      </div>
    </footer>
  );
}
