"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { forgetPortraitPhoto, readPortraitPhoto } from "@/lib/portrait-checkout-photo";

export function PortraitTestDelivery({ orderId, print }: { orderId: string; print: boolean }) {
  const [state, setState] = useState<"waiting" | "generating" | "ready" | "error">("waiting");
  const [message, setMessage] = useState("");
  const busy = useRef(false);
  const endpoint = `/api/checkout/portrait?order=${encodeURIComponent(orderId)}`;

  const fulfill = useCallback(async (replacement?: File) => {
    if (busy.current) return;
    busy.current = true;
    setMessage("");
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "Could not check your order.");
      if (!order.paid) {
        setState("waiting");
        return;
      }
      if (!order.ready) {
        const photo = replacement || await readPortraitPhoto(orderId);
        if (!photo) throw new Error("Choose the original photo to continue. You do not need to pay again.");
        setState("generating");
        const form = new FormData();
        form.set("photo", photo);
        const delivery = await fetch(endpoint, { method: "POST", body: form });
        const result = await delivery.json();
        if (delivery.status === 409) {
          setState("waiting");
          setMessage("Your portraits are already being generated.");
          return;
        }
        if (!delivery.ok || !result.ready) throw new Error(result.error || "Could not generate the pack.");
      }
      setState("ready");
      void forgetPortraitPhoto(orderId).catch(() => undefined);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not complete the order.");
      setState("error");
    } finally {
      busy.current = false;
    }
  }, [endpoint, orderId]);

  useEffect(() => {
    if (state !== "waiting") return;
    const initial = window.setTimeout(() => void fulfill(), 150);
    const poll = window.setInterval(() => void fulfill(), 5000);
    return () => { window.clearTimeout(initial); window.clearInterval(poll); };
  }, [fulfill, state]);

  if (state === "ready") {
    return <section className="mt-4 space-y-3">
      <p role="status">Test payment confirmed. Your portraits are ready.</p>
      <ul className="space-y-2">{[1, 2, 3].map((index) => <li key={index} className="flex flex-wrap gap-4">
        <a className="underline" href={`${endpoint}&file=hd-${index}`}>Download HD {index}</a>
        {print && <a className="underline" href={`${endpoint}&file=print-${index}`}>Download 300 DPI print {index}</a>}
      </li>)}</ul>
      <div className="flex gap-4"><Link className="underline" href="/#portrait-tool">Make another</Link><Link className="underline" href="/#portrait-styles">Try another style</Link></div>
    </section>;
  }
  return <section className="mt-4 space-y-3">
    <p role="status">{message || (state === "generating" ? "Test payment confirmed. Generating your three portraits…" : "Waiting for Creem to confirm your test payment…")}</p>
    {state === "generating" && <progress aria-label="Generating portraits" className="w-full" />}
    {state === "error" && <>
      <button type="button" className="block underline" onClick={() => void fulfill()}>Retry this order</button>
      <label className="block text-sm">Or choose the original photo to send to Volcengine Ark
        <input className="mt-2 block" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void fulfill(file);
        }} />
      </label>
    </>}
  </section>;
}
