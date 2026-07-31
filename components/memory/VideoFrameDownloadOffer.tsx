"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";

export function VideoFrameDownloadOffer({
  memoryId,
  paymentsEnabled,
}: {
  memoryId: string;
  paymentsEnabled: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/creem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memoryId, product: "foreverDownload" }),
      });
      const value = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };
      if (!response.ok || !value.checkoutUrl) {
        throw new Error(value.error || "Could not start image checkout.");
      }
      window.location.assign(value.checkoutUrl);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not start image checkout.",
      );
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-4 max-w-xl rounded-2xl border border-white/10 bg-white/[.035] p-4 text-center">
      <p className="text-sm text-white/55">
        Love this opening frame? Keep the clean, watermark-free HD photo too.
      </p>
      <button
        type="button"
        disabled={!paymentsEnabled || loading}
        onClick={() => void checkout()}
        className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full border border-brand-gold/25 bg-brand-gold/10 px-5 text-sm font-bold text-brand-gold transition hover:bg-brand-gold/15 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle className="animate-spin" size={15} />
        ) : (
          <Download size={15} />
        )}
        {loading ? "Opening secure checkout..." : "Download HD Photo · $2.99"}
      </button>
      {error ? (
        <p className="mt-3 text-xs text-rose-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
