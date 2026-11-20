export async function checkPortraitUpload(photo: File, signal?: AbortSignal) {
  const localPet = await import("./image/detect-portrait-in-browser")
    .then(({ detectPortraitInBrowser }) => detectPortraitInBrowser(photo))
    .catch(() => undefined);
  if (signal?.aborted) throw new DOMException("Photo check cancelled.", "AbortError");
  if (localPet === null) {
    throw new Error("Please choose a clear photo with a cat or dog as the main subject and no people in the picture.");
  }
  const form = new FormData();
  form.set("action", "check-photo");
  form.set("photo", photo);
  const response = await fetch("/api/portrait-preview", { method: "POST", body: form, signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || (data?.pet !== "dog" && data?.pet !== "cat") || typeof data?.proof !== "string") {
    throw new Error(data?.error || "Could not check this photo. Please try again.");
  }
  return { pet: data.pet as "dog" | "cat", proof: data.proof as string };
}
