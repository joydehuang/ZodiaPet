"use client";

import { useEffect, useState } from "react";

export function PortraitCreditWallet({ refresh }: { refresh: number }) {
  const [balance, setBalance] = useState<number>();
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadWallet() {
      try {
        const url = new URL(window.location.href);
        const token = url.searchParams.has("portraitSignIn")
          ? new URLSearchParams(url.hash.slice(1)).get("access_token")
          : null;
        if (token) {
          url.searchParams.delete("portraitSignIn");
          url.hash = "portrait-tool";
          window.history.replaceState(null, "", url);
          const login = await fetch("/api/portrait-credits", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
          });
          if (!login.ok) throw new Error("This sign-in link expired. Request another one.");
        }
        const response = await fetch("/api/portrait-credits", { cache: "no-store" });
        const wallet = await response.json();
        if (!response.ok) throw new Error(wallet.error || "Could not load your balance.");
        if (active) { setSignedIn(Boolean(wallet.signedIn)); setBalance(wallet.balance); }
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "Could not load your balance.");
      }
    }
    void loadWallet();
    return () => { active = false; };
  }, [refresh]);

  async function sendLink() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/portrait-credits", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not send an email.");
      setMessage("Check your inbox for the sign-in link. No payment is needed for your three starter credits.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send an email.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="rounded-xl border border-stone-300 bg-white p-4 text-left text-sm">
    {signedIn ? <p>Balance: <strong>{balance} credits</strong> · Preview: 1 · HD portrait: 5</p> : (
      <form onSubmit={(event) => { event.preventDefault(); void sendLink(); }} className="space-y-2">
        <label htmlFor="portrait-credit-email" className="block font-medium">Get 3 free preview credits</label>
        <p>No card or password. Sign in using an email link.</p>
        <div className="flex flex-wrap gap-2">
          <input id="portrait-credit-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-stone-400 px-3 py-2" />
          <button type="submit" disabled={busy} className="rounded-lg bg-[#77541f] px-4 py-2 text-white">{busy ? "Sending…" : "Send sign-in link"}</button>
        </div>
      </form>
    )}
    {message && <p role="status" className="mt-2">{message}</p>}
  </div>;
}
