export function memoryPaymentsEnabled() {
  return process.env.MEMORY_PAYMENTS_ENABLED === "true";
}

export function freeUnlockModeEnabled() {
  return (
    process.env.FREE_UNLOCK_MODE === "true" || !memoryPaymentsEnabled()
  );
}

export function canAccessMemoryOriginal(memory: {
  payment_status: "unpaid" | "paid";
  free_unlocked_at?: string | null;
}) {
  return memory.payment_status === "paid" || Boolean(memory.free_unlocked_at);
}

/** True only when the caller is the user the memory is bound to. */
export function isMemoryOwner(
  memory: { user_id?: string | null },
  userId: string | null | undefined,
) {
  return Boolean(userId && memory.user_id && memory.user_id === userId);
}

export function canAccessMemoryVideo(memory: {
  video_unlocked_at?: string | null;
}) {
  return !memoryPaymentsEnabled() || Boolean(memory.video_unlocked_at);
}
