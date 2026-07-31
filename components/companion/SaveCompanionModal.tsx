"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, LoaderCircle, Mail, Sparkles, X } from "lucide-react";

export function SaveCompanionModal({
  companionName,
  open,
  onClose,
  onEmailCaptured,
}: {
  companionName: string;
  open: boolean;
  onClose: () => void;
  onEmailCaptured: (email: string) => Promise<{ emailSent: boolean }>;
}) {
  const [email, setEmail] = useState("");
  const [emailCaptured, setEmailCaptured] = useState(false);
  const [emailDelivered, setEmailDelivered] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose, open]);

  useEffect(() => {
    if (!open) {
      setEmail("");
      setEmailCaptured(false);
      setEmailDelivered(false);
      setSubmitting(false);
      setError("");
    }
  }, [open]);

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const result = await onEmailCaptured(email);
      setEmailDelivered(result.emailSent);
      setEmailCaptured(true);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The magic link could not be sent. Please try again.",
      );
    } finally {
      setSubmitting(false);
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
            if (event.target === event.currentTarget) onClose();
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
              aria-label="Close"
              className="absolute right-5 top-5 rounded-full p-2 text-white/45 transition hover:bg-white/10 hover:text-white"
            >
              <X size={19} />
            </button>

            <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-brand-gold/25 bg-brand-gold/10 text-brand-gold">
              <Check size={27} />
            </div>
            <h2
              id="save-companion-title"
              className="relative mt-5 font-display text-3xl font-bold"
            >
              {companionName} has been saved ✨
            </h2>
            <p className="relative mt-4 leading-7 text-white/60">
              Your companion is safe on this device. You can return anytime without creating an account.
            </p>

            <div className="relative mt-7 rounded-3xl border border-white/10 bg-white/[.045] p-5">
              <p className="font-display text-xl font-bold">
                Want to access {companionName} anywhere?
              </p>
              {emailCaptured ? (
                <div className="mt-4">
                  <Check className="mx-auto text-emerald-300" size={22} />
                  <p className="mt-2 text-sm leading-6 text-white/55">
                    {emailDelivered
                      ? `Check your inbox. We sent ${companionName}'s welcome email.`
                      : `${companionName} is safely saved. We could not send the welcome email this time.`}
                  </p>
                </div>
              ) : (
                <form onSubmit={submitEmail} className="mt-4">
                  <p className="text-sm leading-6 text-white/42">
                    Enter your email and we&apos;ll send your companion&apos;s welcome message.
                  </p>
                  <label className="mt-4 flex items-center gap-3 rounded-2xl border border-white/12 bg-white/[.055] px-4 focus-within:border-brand-gold/40 focus-within:ring-2 focus-within:ring-brand-gold/10">
                    <Mail size={18} className="shrink-0 text-brand-gold/70" />
                    <span className="sr-only">Email</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="h-14 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/25"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="magic-button mt-4 h-12 w-full disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <LoaderCircle className="animate-spin" size={16} />
                    ) : (
                      <Sparkles size={16} />
                    )}
                    {submitting ? "Sending Welcome Email..." : "Email My Companion"}
                  </button>
                  {error ? (
                    <p className="mt-3 text-sm text-rose-300" role="alert">
                      {error}
                    </p>
                  ) : null}
                  <p className="mt-3 text-xs text-white/28">
                    Your companion remains safely saved even if email delivery fails.
                  </p>
                </form>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-5 text-sm font-semibold text-white/45 transition hover:text-white"
            >
              Return to {companionName}
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
