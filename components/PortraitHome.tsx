"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PORTRAIT_PRODUCTS } from "@/lib/portrait-products";
import { PortraitTestCheckout } from "@/components/PortraitTestCheckout";
import { PORTRAIT_STYLES } from "@/lib/portrait-styles";
import { PortraitCreditWallet } from "@/components/PortraitCreditWallet";
import { checkPortraitUpload } from "@/lib/portrait-upload-client";

const examples = [
  "Golden retriever in burgundy royal attire",
  "Oil painting of a tabby cat against sage green",
  "Greyhound in Renaissance green velvet",
  "Softly lit memorial portrait of a white spaniel",
  "Watercolor portrait of an orange cat",
  "Aria fantasy portrait of a silver cat in lavender moonlight",
  "Memorial portrait of a black Labrador by a window",
  "Royal portrait of a tuxedo cat against deep blue",
];
const questions = [
  ["Is my photo uploaded?", "The browser first checks the photo on your device when supported. ZodiaPet's server verifies it before generation. Only when you request a portrait is your photo sent to Volcengine Ark. ZodiaPet does not make the uploaded photo public."],
  ["What kind of photo works best?", "Choose a sharp, well-lit photo with your pet’s face visible. Use JPEG, PNG, or WebP under 4 MB."],
  ["Is the preview free?", "Yes. The watermarked AI preview does not require payment or registration where AI previews are enabled."],
  ["Is there a subscription?", "No. Both portrait packs are one-time purchases."],
  ["Will I receive a physical print?", "No. Both packs are digital. The Print Pack includes files sized for 8 × 10 inch prints at 300 DPI."],
] as const;
const links = [
  ["/royal-pet-portrait", "Royal Pet Portrait"],
  ["/pet-memorial-portrait", "Pet Memorial Portrait"],
];

function Example({ index }: { index: number }) {
  if (index === 5) {
    return <img src="/portrait-aria-cat.webp" alt={examples[index]} loading="lazy" width={640} height={640}
      className="aspect-square w-full object-cover" />;
  }
  return (
    <div className="relative aspect-square w-full overflow-hidden bg-stone-200">
      <img
        src="/portrait-examples.jpg"
        alt={examples[index]}
        loading="lazy"
        className="absolute h-[200%] w-[400%] max-w-none"
        style={{ left: `-${(index % 4) * 100}%`, top: index < 4 ? 0 : "-100%" }}
      />
    </div>
  );
}

export function PortraitHome({ testCheckout = false, liveCheckout = false, previewEnabled = false, creditsEnabled = false, photoCheckRequired = false }: { testCheckout?: boolean; liveCheckout?: boolean; previewEnabled?: boolean; creditsEnabled?: boolean; photoCheckRequired?: boolean }) {
  const checkoutEnabled = liveCheckout || testCheckout;
  const visibleQuestions = [
    ["Do I need to register?", creditsEnabled
      ? "You can select a photo without an account. Sign in with an email link to receive 3 free credits. Each watermarked preview uses 1 credit."
      : "You can select a photo without signing in. Follow the instructions on this page to generate a preview."],
    ...questions.map(([name, answer]) => [name, creditsEnabled && name === "Is the preview free?"
      ? "Your 3 starter credits cover up to 3 watermarked previews. After that, each preview costs 1 credit."
      : answer]),
  ];
  const faq = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: visibleQuestions.map(([name, text]) => ({
      "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text },
    })),
  };
  const [photo, setPhoto] = useState<File>();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [style, setStyle] = useState<(typeof PORTRAIT_STYLES)[number]["id"]>("royal");
  const [result, setResult] = useState<Blob>();
  const [resultUrl, setResultUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [walletRefresh, setWalletRefresh] = useState(0);
  const [pet, setPet] = useState("");
  const [photoProof, setPhotoProof] = useState("");
  const [checkingPhoto, setCheckingPhoto] = useState(false);
  const uploadCheck = useRef<AbortController>();
  const picker = useRef<HTMLInputElement>(null);
  const resultPanel = useRef<HTMLElement>(null);
  useEffect(() => () => uploadCheck.current?.abort(), []);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("style");
    const selected = PORTRAIT_STYLES.find((entry) => entry.id === requested);
    if (selected) setStyle(selected.id);
  }, []);

  useEffect(() => {
    if (!result) {
      setResultUrl("");
      return;
    }
    const url = URL.createObjectURL(result);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

  useEffect(() => {
    if (resultUrl) resultPanel.current?.scrollIntoView({ block: "nearest" });
  }, [resultUrl]);

  useEffect(() => {
    if (!busy) return;
    const start = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  useEffect(() => {
    if (!photo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function pick(file?: File) {
    if (!file || busy) return;
    uploadCheck.current?.abort();
    setCheckingPhoto(false);
    setPhotoProof("");
    setPet("");
    setResult(undefined);
    setPhoto(undefined);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size >= 4 * 1024 * 1024 - 2048) {
      setError("Choose a JPEG, PNG, or WebP image smaller than 4 MB.");
      return;
    }
    setError("");
    setPhoto(file);
    if (!photoCheckRequired || !previewEnabled) return;
    const controller = new AbortController();
    uploadCheck.current = controller;
    setCheckingPhoto(true);
    void checkPortraitUpload(file, controller.signal).then((check) => {
      if (controller.signal.aborted) return;
      setPet(check.pet);
      setPhotoProof(check.proof);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not check your photo.");
    }).finally(() => {
      if (!controller.signal.aborted) setCheckingPhoto(false);
    });
  }

  async function generate() {
    if (!photo || busy || !previewEnabled || (photoCheckRequired && !photoProof)) return;
    setError("");
    setResult(undefined);
    setElapsed(0);
    setBusy(true);
    try {
      const form = new FormData();
      form.set("photo", photo);
      form.set("style", style);
      if (photoProof) form.set("proof", photoProof);
      const response = await fetch("/api/portrait-preview", { method: "POST", body: form });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Could not generate a preview.");
      }
      setResult(await response.blob());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not generate a preview.");
    } finally {
      setBusy(false);
      setWalletRefresh((value) => value + 1);
    }
  }

  async function sharePreview() {
    if (!result) return;
    const file = new File([result], "zodiapet-preview.jpg", { type: "image/jpeg" });
    if (!navigator.canShare?.({ files: [file] })) return;
    await navigator.share({ files: [file], text: "My ZodiaPet portrait preview" }).catch(() => undefined);
  }

  return (
    <main className="bg-[#fbf7ee] text-[#39291d]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-serif text-2xl font-semibold">ZodiaPet</Link>
        <nav aria-label="Main navigation" className="flex flex-wrap justify-end gap-x-4 gap-y-2 text-sm underline-offset-4">
          <Link className="hover:underline" href="/royal-pet-portrait">Royal portraits</Link>
          <Link className="hover:underline" href="/pet-memorial-portrait">Memorial portraits</Link>
          <Link className="hover:underline" href="/discover">Discover</Link>
        </nav>
      </header>
      <section id="portrait-tool" className="mx-auto max-w-4xl space-y-5 px-6 pb-9 pt-5 text-center sm:pt-8">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">AI Pet Portrait From Your Photo</h1>
        <p className="text-stone-700">{previewEnabled ? "Upload one photo. Free preview in about 30 seconds." : "Choose one photo to get started. AI previews are not enabled here yet."}</p>
        <div className="relative flex min-h-44 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#9b7b43] bg-[#fffdf8] p-6" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); pick(event.dataTransfer.files[0]); }}>
          <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { pick(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
          {preview && <img src={preview} alt="Your selected pet photo" onError={() => setError("This image could not be opened. Please choose another photo.")} className="mx-auto mb-4 max-h-48 rounded-lg object-contain" />}
          <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="rounded-xl px-6 py-3 font-semibold text-[#77541f] after:absolute after:inset-0 disabled:opacity-60">{preview ? "Choose another photo" : "Drop a photo here, or tap to choose from your library"}</button>
        </div>
        {checkingPhoto && <p role="status" className="text-sm">Checking whether your photo shows a dog or cat…</p>}
        {pet && <p role="status" className="text-sm font-semibold text-emerald-800">Detected: {pet === "dog" ? "Dog" : "Cat"} · Ready to generate</p>}
        {error && photoCheckRequired && !photoProof && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <p className="text-sm text-stone-700">{creditsEnabled ? "3 starter credits · No payment needed to preview" : "No account needed"} · Your photo won’t be made public.</p>
        {photoCheckRequired && previewEnabled && <p className="text-xs text-stone-700">Selecting a photo starts a pet-only check on your device and our server. Ark receives your photo only when you request a portrait.</p>}
      </section>
      <div className="mx-auto max-w-4xl space-y-14 px-6 pb-16">
        <section id="portrait-styles">
          <h2 className="mb-4 font-serif text-3xl">Choose a style</h2>
          <div className="grid auto-cols-[9rem] grid-flow-col gap-3 overflow-x-auto pb-3 sm:auto-cols-[minmax(8rem,1fr)]">
            {PORTRAIT_STYLES.map(({ id, label }, index) => <button key={id} type="button" disabled={busy} aria-pressed={style === id} onClick={() => { setStyle(id); setResult(undefined); }} className={`overflow-hidden rounded-xl border-2 text-sm font-medium ${style === id ? "border-amber-800 bg-amber-50" : "border-stone-200 bg-white"}`}><Example index={index} /><span className="block p-3">{label}</span></button>)}
          </div>
          <div className="mt-4 space-y-2">
            {creditsEnabled && <PortraitCreditWallet refresh={walletRefresh} />}
            {creditsEnabled && checkoutEnabled && !resultUrl && photo && photoProof && !busy &&
              <PortraitTestCheckout photo={photo} photoProof={photoProof} style={style} creditsEnabled testMode={testCheckout} />}
            {creditsEnabled && !photoProof && <p className="text-sm text-stone-700">Choose a pet photo to buy credits for your portrait. You can also try a preview with your starter credits first.</p>}
            <button type="button" disabled={!photo || busy || !previewEnabled || (photoCheckRequired && !photoProof)} onClick={generate} className="w-full rounded-xl bg-[#77541f] px-6 py-3 font-semibold text-white disabled:opacity-50">{checkingPhoto ? "Checking photo…" : busy ? "Generating…" : "Generate free preview"}</button>
            {previewEnabled && <p className="text-xs text-stone-700">By generating, you send your selected photo to Volcengine Ark to make a watermarked preview.</p>}
            {error && (!photoCheckRequired || photoProof) && <p role="alert" className="text-sm text-red-800">{error}</p>}
          </div>
        </section>
        {busy && <section aria-label="Generating preview" className="rounded-xl bg-white p-5">
          <p role="status">Generating your watermarked preview… {elapsed}s</p>
          <progress aria-label="Generating preview" className="my-3 w-full" />
          <div className="mx-auto max-w-36"><Example index={[0, 3, 4][Math.floor(elapsed / 4) % 3]} /></div>
          <p className="mt-3 text-sm text-stone-700">{elapsed > 60 ? "This is taking longer than usual; keep this tab open." : "Example artwork while you wait."}</p>
        </section>}
        {resultUrl && <section ref={resultPanel} className="rounded-xl bg-white p-5">
          <h2 className="mb-3 font-serif text-3xl">Your portrait preview</h2>
          {pet && <p className="mb-2 text-sm">Detected: {pet}</p>}
          <img src={resultUrl} alt="Your AI-generated portrait with a watermark across the center" className="mx-auto max-h-[34rem] rounded-xl" />
          <p className="mt-4 text-sm">Share the watermarked preview or choose a pack for high-resolution downloads.</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm underline">
            <button type="button" onClick={sharePreview}>Share preview</button>
            <a href={resultUrl} download="zodiapet-preview.jpg">Save preview card</a>
          </div>
          {checkoutEnabled && photo && <PortraitTestCheckout photo={photo} photoProof={photoProof} style={style} creditsEnabled={creditsEnabled} testMode={testCheckout} />}
        </section>}
        <section className="rounded-2xl bg-stone-100 p-6">
          <h2 className="font-serif text-3xl">How it works</h2>
          <ol className="mt-4 grid list-inside list-decimal gap-3 sm:grid-cols-3">
            <li>Upload a favorite pet photo.</li><li>Choose your portrait style.</li><li>Preview for free, then buy only if you like it.</li>
          </ol>
          <p className="mt-4 text-sm text-stone-600">One-time payment. No subscription.</p>
        </section>
        <section>
          <h2 className="mb-4 font-serif text-3xl">Portrait inspiration</h2>
          <p className="mb-4 text-sm text-stone-600">AI-generated style examples, not customer orders.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {examples.map((label, index) => <figure key={label} className="overflow-hidden rounded-xl bg-white"><Example index={index} /><figcaption className="p-3 text-sm">{label}</figcaption></figure>)}
          </div>
        </section>
        <section>
          <h2 className="mb-4 font-serif text-3xl">Portrait packs</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {Object.values(PORTRAIT_PRODUCTS).map((product) => <article key={product.title} className="rounded-xl border border-stone-300 bg-white p-6"><h3 className="font-serif text-xl">{product.title}</h3><p className="mt-2 text-2xl font-semibold">${(product.priceCents / 100).toFixed(2)} <span className="text-sm font-normal">USD · one-time</span></p><p className="mt-2 text-sm">{creditsEnabled ? `${product.credits} credits · ` : ""}{product.imageCount} high-resolution portraits{product.print ? " + 8 × 10 inch print files at 300 DPI" : ""}.</p></article>)}
          </div>
          {testCheckout && <p className="mt-3 text-sm text-stone-600">Test checkout only. No real payment is collected.</p>}
        </section>
        <section>
          <h2 className="mb-4 font-serif text-3xl">Frequently asked questions</h2>
          {visibleQuestions.map(([question, answer]) => <details key={question} className="border-b border-stone-300 py-4"><summary className="cursor-pointer font-medium">{question}</summary><p className="mt-2 text-stone-700">{answer}</p></details>)}
        </section>
      </div>
      <div className="border-t border-stone-300">
        <nav aria-label="Explore portrait styles" className="mx-auto flex max-w-4xl flex-wrap gap-5 px-6 py-6 text-sm">
          {links.map(([href, label]) => <Link key={href} href={href} className="underline underline-offset-4">{label}</Link>)}
        </nav>
      </div>
    </main>
  );
}
