import {
  createDefaultAriaCompanion,
  GeneratedCompanion,
  normalizeMvpCompanion,
} from "@/lib/pet/generator";

export type SavedCompanion = {
  user: { id: string };
  companion: GeneratedCompanion & {
    user_id: string;
    reference_image: string;
    reference_image_position?: string;
  };
};

export type GuestCompanionSnapshot = {
  companion_id: string;
  companion_name: string;
  zodiac: string;
  cosmic_form: string;
  element: string;
  image_reference: string;
  created_at: string;
};

export type CompanionEmailInterest = {
  companion_id: string;
  email: string;
  captured_at: string;
};

export type CompanionEmailBinding = {
  companion_id: string;
  email: string;
  requested_at: string;
};

const USER_KEY = "zodiapet-mvp-user-id";
const SAVED_KEY = "zodiapet-mvp-companion";
const PENDING_KEY = "zodiapet-mvp-pending-companion";
const GUEST_SNAPSHOT_KEY = "zodiapet-mvp-guest-companion";
const EMAIL_BINDING_KEY = "zodiapet-mvp-companion-email-binding";
const EMAIL_INTEREST_KEY = "zodiapet-mvp-companion-email-interest";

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
  if (!value) return null;
  const parsed = JSON.parse(value) as GeneratedCompanion;
  const normalized = normalizeMvpCompanion(parsed);
  if (normalized !== parsed) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

export function saveGuestCompanionSnapshot(
  companion: GeneratedCompanion,
): GuestCompanionSnapshot {
  const snapshot: GuestCompanionSnapshot = {
    companion_id: companion.id,
    companion_name: companion.name,
    zodiac: companion.zodiac,
    cosmic_form: companion.formName,
    element: companion.starForm,
    image_reference: companion.image,
    created_at: companion.created_at,
  };
  if (storageAvailable()) {
    localStorage.setItem(GUEST_SNAPSHOT_KEY, JSON.stringify(snapshot));
  }
  return snapshot;
}

export function setMvpUserId(userId: string) {
  if (storageAvailable()) localStorage.setItem(USER_KEY, userId);
}

export function saveCompanionEmailInterest(
  companionId: string,
  email: string,
) {
  if (!storageAvailable()) return;
  const interest: CompanionEmailInterest = {
    companion_id: companionId,
    email: email.trim().toLowerCase(),
    captured_at: new Date().toISOString(),
  };
  localStorage.setItem(EMAIL_INTEREST_KEY, JSON.stringify(interest));
}

export function getGuestCompanionSnapshot() {
  if (!storageAvailable()) return null;
  const value = localStorage.getItem(GUEST_SNAPSHOT_KEY);
  if (!value) return null;
  try {
    return JSON.parse(value) as GuestCompanionSnapshot;
  } catch {
    localStorage.removeItem(GUEST_SNAPSHOT_KEY);
    return null;
  }
}

export function markCompanionEmailBinding(companionId: string, email: string) {
  if (!storageAvailable()) return;
  const binding: CompanionEmailBinding = {
    companion_id: companionId,
    email: email.trim().toLowerCase(),
    requested_at: new Date().toISOString(),
  };
  localStorage.setItem(EMAIL_BINDING_KEY, JSON.stringify(binding));
}

export function hasCompanionEmailBinding(companionId: string) {
  if (!storageAvailable()) return false;
  const value = localStorage.getItem(EMAIL_BINDING_KEY);
  if (!value) return false;
  try {
    const binding = JSON.parse(value) as CompanionEmailBinding;
    return binding.companion_id === companionId;
  } catch {
    localStorage.removeItem(EMAIL_BINDING_KEY);
    return false;
  }
}

export function saveCompanion(companion: GeneratedCompanion): SavedCompanion {
  const userId = getOrCreateMvpUserId();
  const existing = getSavedCompanion();
  if (
    existing?.companion.id === companion.id &&
    existing.user.id === userId
  ) {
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

/**
 * Companion the memory studio should open with.
 * A saved Aria wins, including one created from a birthday.
 * An in-progress reveal is saved next so that path is not dropped.
 * Otherwise a default Fire Form Aria is stored for this visitor.
 */
export function ensureAriaForMemoryStudio(): SavedCompanion | null {
  const saved = getSavedCompanion();
  if (saved) return saved;

  const pending = getPendingCompanion();
  if (pending) {
    saveGuestCompanionSnapshot(pending);
    return saveCompanion(pending);
  }

  if (!storageAvailable()) return null;
  const created = createDefaultAriaCompanion();
  saveGuestCompanionSnapshot(created);
  return saveCompanion(created);
}

export function getSavedCompanion() {
  if (!storageAvailable()) return null;
  const value = localStorage.getItem(SAVED_KEY);
  if (!value) return null;
  const parsed = JSON.parse(value) as SavedCompanion;
  const normalized = normalizeMvpCompanion(parsed.companion);
  if (normalized === parsed.companion) return parsed;

  const migrated: SavedCompanion = {
    ...parsed,
    companion: {
      ...parsed.companion,
      ...normalized,
      user_id: parsed.user.id,
      reference_image: normalized.image,
      reference_image_position: normalized.imagePosition,
    },
  };
  localStorage.setItem(SAVED_KEY, JSON.stringify(migrated));
  return migrated;
}
