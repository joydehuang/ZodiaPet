"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { forgetPortraitPhoto, readPortraitPhoto, rememberPortraitPhoto } from "@/lib/portrait-checkout-photo";
import { checkPortraitUpload } from "@/lib/portrait-upload-client";

export function PortraitTestDelivery({ orderId, print, emailEnabled, testMode }: { orderId: string; print: boolean; emailEnabled: boolean; testMode: boolean }) {
  const [state, setState] = useState<"waiting" | "generating" | "ready" | "error">("waiting");
  const [message, setMessage] = useState("");
  const busy = useRef(false);
  const started = useRef(false);
  const [paid, setPaid] = useState(false);
  const [balance, setBalance] = useState<number>();
  const [email, setEmail] = useState("");
  const [emailStatus, setEmailStatus] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const endpoint = `/api/checkout/portrait?order=${encodeURIComponent(orderId)}`;

  const fulfill = useCallback(async (replacement?: File, retry = false) => {
    if (busy.current) return;
    busy.current = true;
    setMessage("");
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "Could not check your order.");
      setPaid(Boolean(order.paid));
      if (typeof order.balance === "number") setBalance(order.balance);
      if (!order.paid) {
        setState("waiting");
        return;
      }
      if (!order.ready) {
        if (order.generating) {
          started.current = true;
          setState("generating");
          return;
        }
        if (started.current && !retry) {
          throw new Error("Generation did not finish. Retry this order without paying again.");
        }
        const saved = replacement ? { photo: replacement, proof: undefined } : await readPortraitPhoto(orderId);
        const photo = saved?.photo;
        if (!photo) throw new Error("Choose the original photo to continue. You do not need to pay again.");
        let proof = saved?.proof;
        if (order.photoCheckRequired && (!proof || Number(proof.split(".")[1]) <= Date.now())) {
          setMessage("Checking your photo before generation…");
          proof = (await checkPortraitUpload(photo)).proof;
          await rememberPortraitPhoto(orderId, photo, proof);
        }
        setMessage("");
        setState("generating");
        const form = new FormData();
        form.set("photo", photo);
        if (proof) form.set("proof", proof);
        const delivery = await fetch(endpoint, { method: "POST", body: form });
        const result = await delivery.json();
        if (delivery.status === 425) {
          setState("waiting");
          setMessage("Waiting for Creem to add your purchased credits. No need to pay again.");
          return;
        }
        if (delivery.status === 409 || (delivery.status === 202 && result.generating)) {
          started.current = true;
          setState("generating");
          return;
        }
        if (!delivery.ok || !result.ready) throw new Error(result.error || "Could not generate the pack.");
        if (typeof result.balance === "number") setBalance(result.balance);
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
    if (state !== "waiting" && state !== "generating") return;
    const initial = window.setTimeout(() => void fulfill(), 150);
    const poll = window.setInterval(() => void fulfill(), 5000);
    return () => { window.clearTimeout(initial); window.clearInterval(poll); };
  }, [fulfill, state]);

  async function requestEmail() {
    setEmailBusy(true);
    setEmailStatus("");
    try {
      const response = await fetch(`${endpoint}&action=notify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save email notification.");
      setEmailStatus(state === "ready" ? "Email notification requested. Check your inbox." : "Email saved. You can close this tab after generation has started.");
    } catch (error) {
      setEmailStatus(error instanceof Error ? error.message : "Could not save email notification.");
    } finally {
      setEmailBusy(false);
    }
  }

  const notification = paid && emailEnabled && (
    <form className="mt-5 space-y-2 rounded-xl border border-stone-300 p-4" onSubmit={(event) => { event.preventDefault(); void requestEmail(); }}>
      <label className="block font-medium" htmlFor="portrait-delivery-email">Email me the download links</label>
      <p className="text-sm text-stone-700">Optional. We’ll send a private link when the portraits are ready.</p>
      <div className="flex flex-wrap gap-2">
        <input id="portrait-delivery-email" className="min-w-0 flex-1 rounded-lg border border-stone-400 bg-white px-3 py-2" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} required />
        <button type="submit" disabled={emailBusy} className="rounded-lg bg-stone-900 px-4 py-2 text-white disabled:opacity-60">{emailBusy ? "Saving…" : "Email my downloads"}</button>
      </div>
      {emailStatus && <p role="status" className="text-sm">{emailStatus}</p>}
    </form>
  );

  if (state === "ready") {
    return <section className="mt-4 space-y-3">
      <p role="status">{testMode ? "Test payment" : "Payment"} confirmed. Your portraits are ready.</p>
      {balance !== undefined && <p>Your remaining balance: {balance} credits.</p>}
      <ul className="space-y-2">{[1, 2, 3].map((index) => <li key={index} className="flex flex-wrap gap-4">
        <a className="underline" href={`${endpoint}&file=hd-${index}`}>Download HD {index}</a>
        {print && <a className="underline" href={`${endpoint}&file=print-${index}`}>Download 300 DPI print {index}</a>}
      </li>)}</ul>
      {notification}
      <div className="flex gap-4"><Link className="underline" href="/#portrait-tool">Make another</Link><Link className="underline" href="/#portrait-styles">Try another style</Link></div>
    </section>;
  }
  return <section className="mt-4 space-y-3">
    <p role="status">{message || (state === "generating" ? "Payment confirmed. Generating your three portraits…" : `Waiting for Creem to confirm your ${testMode ? "test " : ""}payment…`)}</p>
    {state === "generating" && <>
      <progress aria-label="Generating portraits" className="w-full" />
      <p className="text-sm text-stone-700">Allow about 1–3 minutes for all three portraits. It may take longer at busy times.</p>
    </>}
    {notification}
    {state === "error" && <>
      <button type="button" className="block underline" onClick={() => void fulfill(undefined, true)}>Retry this order</button>
      <label className="block text-sm">Or choose the original photo to send to Volcengine Ark
        <input className="mt-2 block" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void fulfill(file, true);
        }} />
      </label>
    </>}
  </section>;
}
