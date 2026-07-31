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

export function canAccessMemoryVideo(memory: {
  video_unlocked_at?: string | null;
}) {
  return !memoryPaymentsEnabled() || Boolean(memory.video_unlocked_at);
}
