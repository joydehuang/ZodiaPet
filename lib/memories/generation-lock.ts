type LockRegistry = Map<string, Promise<void>>;

const globalLocks = globalThis as typeof globalThis & {
  __zodiapetMemoryGenerationLocks?: LockRegistry;
};

const locks =
  globalLocks.__zodiapetMemoryGenerationLocks ||
  (globalLocks.__zodiapetMemoryGenerationLocks = new Map());

/**
 * Serializes duplicate requests inside one Next.js process. The database claim
 * provides the second layer of protection when multiple server instances run.
 */
export async function acquireMemoryGenerationLock(memoryId: string) {
  const existing = locks.get(memoryId);
  const previous = existing || Promise.resolve();
  let openGate: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    openGate = resolve;
  });
  const current = previous.then(() => gate);
  locks.set(memoryId, current);
  await previous;

  let released = false;
  return {
    waited: Boolean(existing),
    release: () => {
      if (released) return;
      released = true;
      openGate?.();
      if (locks.get(memoryId) === current) locks.delete(memoryId);
    },
  };
}
