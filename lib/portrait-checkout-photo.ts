async function photoStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("zodiapet-portrait-checkout", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("photos", mode);
      const request = action(transaction.objectStore("photos"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function rememberPortraitPhoto(orderId: string, photo: File) {
  return photoStore("readwrite", (store) => store.put(photo, orderId));
}

export function readPortraitPhoto(orderId: string): Promise<File | undefined> {
  return photoStore("readonly", (store) => store.get(orderId));
}

export function forgetPortraitPhoto(orderId: string) {
  return photoStore("readwrite", (store) => store.delete(orderId));
}
