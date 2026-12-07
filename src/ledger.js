"use strict";

// Bestellungen und offene Deckel werden gemeinsam geschrieben. Zwei Fenster
// können so Runden hinzufügen, ohne die Änderungen des anderen zu verlieren.
const register = (() => {
  const opening = new Promise((resolve, reject) => {
    const request = indexedDB.open("bratapfelrechner-kasse", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("register");
      let history = [];
      try {
        const previous = JSON.parse(localStorage.getItem("bratapfelrechner-history-v1") || "[]");
        if (Array.isArray(previous)) history = previous.slice(0, 50);
      } catch { /* Bei der ersten Verwendung ist noch kein Verlauf vorhanden. */ }
      store.put({ history, tabs: [] }, "stand");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  async function access(change) {
    const database = await opening;
    return new Promise((resolve, reject) => {
      const transaction = database.transaction("register", change ? "readwrite" : "readonly");
      const store = transaction.objectStore("register");
      const request = store.get("stand");
      let data, failure;
      request.onsuccess = () => {
        data = request.result;
        if (!change) return;
        try {
          change(data);
          store.put(data, "stand");
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => resolve(data);
      transaction.onabort = () => reject(failure || transaction.error || new Error("Speichern fehlgeschlagen."));
    });
  }
  return { read: () => access(), update: access };
})();
