import { useCallback, useEffect, useSyncExternalStore } from "react";

import api from "../services/api";

// Shared watchlist store used by every component, so Home, the Hero,
// movie rows and the details page always agree.
//
// Signed in  -> stored on the backend (/api/watchlists).
// Signed out -> stored in this browser, then moved to the account on sign-in.

const GUEST_KEY = "watchlist";
const LEGACY_KEYS = ["primeVideoWatchlist", "movie-watchlist"];
const OBJECT_ID = /^[a-f0-9]{24}$/i;

let savedIds = new Set();
let loadedForToken; // undefined = never loaded
let loadingPromise = null;
let isLoaded = false;
const listeners = new Set();

const getToken = () => {
  try {
    return localStorage.getItem("token") || null;
  } catch {
    return null;
  }
};

const toId = (movieOrId) =>
  typeof movieOrId === "string"
    ? movieOrId
    : String(movieOrId?._id || movieOrId?.id || "");

const emit = () => listeners.forEach((listener) => listener());

const setIds = (next) => {
  savedIds = next;
  emit();
};

const readGuestIds = () => {
  const ids = new Set();

  for (const key of [GUEST_KEY, ...LEGACY_KEYS]) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(parsed)) {
        parsed.map(toId).filter((id) => OBJECT_ID.test(id)).forEach((id) => ids.add(id));
      }
    } catch {
      // Ignore unreadable storage.
    }
  }

  return ids;
};

const writeGuestIds = (ids) => {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify([...ids]));
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Browser storage may be unavailable.
  }
};

const clearGuestIds = () => {
  try {
    [GUEST_KEY, ...LEGACY_KEYS].forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore.
  }
};

async function load() {
  const token = getToken();

  if (loadedForToken === token) return;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      if (!token) {
        setIds(readGuestIds());
        return;
      }

      // Move anything saved while signed out into the account.
      const guestIds = readGuestIds();
      await Promise.allSettled(
        [...guestIds].map((id) => api.post(`/watchlists/${id}`)),
      );
      clearGuestIds();

      const response = await api.get("/watchlists");
      const items = Array.isArray(response.data) ? response.data : [];

      setIds(
        new Set(
          items
            .map((item) => toId(item.movie))
            .filter(Boolean),
        ),
      );
    } catch (error) {
      console.error("Could not load watchlist:", error);
    } finally {
      loadedForToken = token;
      loadingPromise = null;
      isLoaded = true;
      emit();
    }
  })();

  return loadingPromise;
}

async function toggle(movieOrId) {
  const id = toId(movieOrId);
  if (!OBJECT_ID.test(id)) return;

  const wasSaved = savedIds.has(id);
  const next = new Set(savedIds);
  wasSaved ? next.delete(id) : next.add(id);
  setIds(next); // optimistic update

  if (!getToken()) {
    writeGuestIds(next);
    return;
  }

  try {
    if (wasSaved) {
      await api.delete(`/watchlists/${id}`);
    } else {
      await api.post(`/watchlists/${id}`);
    }
  } catch (error) {
    const status = error.response?.status;
    // Already in the desired state on the server: keep the optimistic value.
    const alreadyDone =
      (!wasSaved && status === 400) || (wasSaved && status === 404);

    if (!alreadyDone) {
      const reverted = new Set(savedIds);
      wasSaved ? reverted.add(id) : reverted.delete(id);
      setIds(reverted);
      throw error;
    }
  }
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => savedIds;
const getIsLoaded = () => isLoaded;

export default function useWatchlist() {
  const ids = useSyncExternalStore(subscribe, getSnapshot);
  const isReady = useSyncExternalStore(subscribe, getIsLoaded);

  useEffect(() => {
    load();
  }, []);

  const isSaved = useCallback(
    (movieOrId) => ids.has(toId(movieOrId)),
    [ids],
  );

  return { isSaved, toggle, isReady, count: ids.size };
}
