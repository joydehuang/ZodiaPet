import { GeneratedCompanion } from "@/lib/pet/generator";

export type SavedCompanion = {
  user: { id: string };
  companion: GeneratedCompanion & {
    user_id: string;
    reference_image: string;
    reference_image_position?: string;
  };
};

const USER_KEY = "zodiapet-mvp-user-id";
const SAVED_KEY = "zodiapet-mvp-companion";
const PENDING_KEY = "zodiapet-mvp-pending-companion";

function storageAvailable() {
  return typeof window !== "undefined";
}

export function getOrCreateMvpUserId() {
  if (!storageAvailable()) return "";
  const existing = localStorage.getItem(USER_KEY);
  if (existing) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(USER_KEY, id);
  return id;
}

export function setPendingCompanion(companion: GeneratedCompanion) {
  if (storageAvailable()) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(companion));
  }
}

export function getPendingCompanion() {
  if (!storageAvailable()) return null;
  const value = sessionStorage.getItem(PENDING_KEY);
  return value ? (JSON.parse(value) as GeneratedCompanion) : null;
}

export function saveCompanion(companion: GeneratedCompanion): SavedCompanion {
  const userId = getOrCreateMvpUserId();
  const existing = getSavedCompanion();
  if (existing?.companion.id === companion.id) {
    sessionStorage.removeItem(PENDING_KEY);
    return existing;
  }
  const saved: SavedCompanion = {
    user: { id: userId },
    companion: {
      ...companion,
      user_id: userId,
      reference_image: companion.image,
      reference_image_position: companion.imagePosition,
    },
  };
  localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  sessionStorage.removeItem(PENDING_KEY);
  return saved;
}

export function getSavedCompanion() {
  if (!storageAvailable()) return null;
  const value = localStorage.getItem(SAVED_KEY);
  return value ? (JSON.parse(value) as SavedCompanion) : null;
}
