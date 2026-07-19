"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, LoaderCircle, Mail, Sparkles, X } from "lucide-react";
import { GeneratedCompanion } from "@/lib/pet/generator";

type SaveResponse = {
  ok?: boolean;
  magicLinkSent?: boolean;
  localOnly?: boolean;
  authConfigured?: boolean;
  error?: string;
};

export function SaveCompanionModal({
  companion,
  open,
  onClose,
  onSaved,
}: {
  companion: GeneratedCompanion;
  open: boolean;
  onClose: () => void;
  onSaved: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SaveResponse | null>(null);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [loading, onClose, open]);

  useEffect(() => {
    if (!open) result && setResult(null);
  }, [open, result]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companion: {
            id: companion.id,
            name: companion.name,
            form: companion.formName,
            zodiac: companion.zodiac,
            reference_image: companion.image,
          },
        }),
      });
      const payload = (await response.json()) as SaveResponse;
      if (!response.ok) throw new Error(payload.error || "The magic link could not be sent.");
      setResult(payload);
      onSaved(email);
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#050817]/80 px-5 py-8 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-companion-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-brand-gold/20 bg-[#111632]/95 p-7 text-center shadow-[0_30px_100px_rgba(0,0,0,.65),0_0_70px_rgba(108,74,182,.2)] sm:p-9"
          >
            <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-brand-purple/30 blur-[65px]" />
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close"
              className="absolute right-5 top-5 rounded-full p-2 text-white/45 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
            >
              <X size={19} />
            </button>

            <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-brand-gold/25 bg-brand-gold/10 text-brand-gold">
              {result?.ok ? <Check size={26} /> : <Sparkles size={27} />}
            </div>
            <h2 id="save-companion-title" className="relative mt-5 font-display text-3xl font-bold">
              Save Aria Forever ✨
            </h2>

            {result?.ok ? (
              <div className="relative">
                <p className="mt-4 leading-7 text-white/65">
                  {result.magicLinkSent
                    ? "A magic link is on its way. Open it anytime to return to Aria."
                    : "Aria is safe on this device. Email magic links will activate when Supabase is configured."}
                </p>
                <button type="button" onClick={onClose} className="magic-button mt-7 w-full">
                  Return to Aria
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="relative mt-4">
                <p className="leading-7 text-white/58">
                  Receive a magic link to return to your companion anytime.
                </p>
                <label className="mt-7 block text-left text-xs font-bold uppercase tracking-[.16em] text-white/45">
                  Email
                  <span className="mt-2 flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[.055] px-4 focus-within:border-brand-gold/40 focus-within:ring-2 focus-within:ring-brand-gold/10">
                    <Mail size={18} className="shrink-0 text-brand-gold/70" />
                    <input
                      type="email"
                      required
                      autoFocus
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="h-14 min-w-0 flex-1 bg-transparent text-base font-normal normal-case tracking-normal text-white outline-none placeholder:text-white/25"
                    />
                  </span>
                </label>
                {result?.error ? (
                  <p role="alert" className="mt-4 text-sm leading-6 text-rose-300">
                    {result.error}
                  </p>
                ) : null}
                <button type="submit" disabled={loading} className="magic-button mt-6 w-full disabled:cursor-wait disabled:opacity-65">
                  {loading ? <LoaderCircle size={18} className="animate-spin" /> : <Sparkles size={18} />}
                  {loading ? "Sending..." : "Send Magic Link"}
                </button>
                <p className="mt-4 text-xs leading-5 text-white/32">
                  No password required. Your companion is already safe on this device.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
