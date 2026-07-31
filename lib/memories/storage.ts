import { promises as fs } from "fs";
import path from "path";
import { supabaseProjectUrl } from "@/lib/supabase/url";

const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publicFolders = new Set([
  "memory-results",
  "memory-previews",
  "memory-videos",
]);

function contentTypeFor(assetPath: string) {
  switch (path.extname(assetPath).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".png":
      return "image/png";
    case ".mp4":
      return "video/mp4";
    default:
      return "application/octet-stream";
  }
}

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-");
}

function safeAssetPath(root: string, assetPath: string) {
  const normalized = assetPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const segments = normalized.split("/").filter(Boolean);
  if (!segments.length || segments.some((segment) => segment === "..")) {
    throw new Error("Invalid memory asset path.");
  }
  const resolvedRoot = path.resolve(root);
  const resolved = path.resolve(resolvedRoot, ...segments);
  if (!resolved.startsWith(`${resolvedRoot}${path.sep}`)) {
    throw new Error("Invalid memory asset path.");
  }
  return resolved;
}

async function uploadSupabaseAsset(
  objectPath: string,
  file: Blob,
  isPublic: boolean,
) {
  if (!supabaseProjectUrl || !key) throw new Error("Supabase Storage is not configured.");
  const response = await fetch(`${supabaseProjectUrl}/storage/v1/object/${objectPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": file.type || "image/png",
      "x-upsert": "false",
    },
    body: await file.arrayBuffer(),
  });
  if (!response.ok) throw new Error("Supabase Storage upload failed.");
  return isPublic
    ? `${supabaseProjectUrl}/storage/v1/object/public/${objectPath}`
    : `supabase://${objectPath}`;
}

export async function saveAsset(folder: string, file: Blob, name: string) {
  const objectPath = `${folder}/${crypto.randomUUID()}-${safeName(name)}`;
  if (supabaseProjectUrl && key) {
    return uploadSupabaseAsset(objectPath, file, publicFolders.has(folder));
  }

  const publicRoot = path.join(process.cwd(), "public", "memory-assets");
  const filePath = safeAssetPath(publicRoot, objectPath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, Buffer.from(await file.arrayBuffer()));
  return `/memory-assets/${objectPath}`;
}

export async function savePrivateAsset(folder: string, file: Blob, name: string) {
  const objectPath = `${folder}/${crypto.randomUUID()}-${safeName(name)}`;
  if (supabaseProjectUrl && key) return uploadSupabaseAsset(objectPath, file, false);

  const privateRoot = path.join(process.cwd(), ".data", "private-assets");
  const filePath = safeAssetPath(privateRoot, objectPath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, Buffer.from(await file.arrayBuffer()));
  return `private-local://${objectPath}`;
}

export async function loadAsset(assetUrl: string, origin: string) {
  if (assetUrl.startsWith("supabase://") && supabaseProjectUrl && key) {
    const objectPath = assetUrl.slice("supabase://".length);
    const response = await fetch(`${supabaseProjectUrl}/storage/v1/object/${objectPath}`, {
      headers: { Authorization: `Bearer ${key}`, apikey: key },
    });
    if (!response.ok) throw new Error("Could not load source photo.");
    return response.blob();
  }

  if (assetUrl.startsWith("private-local://")) {
    const privateRoot = path.join(process.cwd(), ".data", "private-assets");
    const filePath = safeAssetPath(
      privateRoot,
      assetUrl.slice("private-local://".length),
    );
    const file = await fs.readFile(filePath);
    return new Blob([new Uint8Array(file)], {
      type: contentTypeFor(filePath),
    });
  }

  if (
    assetUrl.startsWith("/memory-assets/") ||
    assetUrl.startsWith("/assets/forms/")
  ) {
    const publicRoot = path.join(process.cwd(), "public");
    const filePath = safeAssetPath(publicRoot, assetUrl);
    const file = await fs.readFile(filePath);
    return new Blob([new Uint8Array(file)], {
      type: contentTypeFor(assetUrl),
    });
  }

  const response = await fetch(new URL(assetUrl, origin));
  if (!response.ok) throw new Error("Could not load source photo.");
  return response.blob();
}
