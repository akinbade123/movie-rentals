import { useEffect, useSyncExternalStore } from "react";

import { getMovies } from "../services/api";
import { fetchSavedMovies, withFastMedia } from "../utils/media";
import { getMovieArray } from "../utils/movie";

// One movie list shared by every page, so moving around the site is instant.
// The last list is also kept in this browser: returning visitors see movies
// straight away while a fresh list loads quietly behind them.

const STORAGE_KEY = "movies-cache-2";
const FRESH_FOR = 60 * 1000;
const KEEP_FOR = 24 * 60 * 60 * 1000;
const RETRY_DELAYS = [2000, 5000];
// When to ask again after getting an earlier copy of the list.
const CHECK_AGAIN_AFTER = 20 * 1000;

const readStored = () => {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
        const isUsable =
            Array.isArray(stored?.movies) &&
            stored.movies.length > 0 &&
            Date.now() - stored.savedAt < KEEP_FOR;

        return isUsable ? stored.movies : null;
    } catch {
        return null;
    }
};

const store = (movies) => {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ savedAt: Date.now(), movies })
        );
    } catch {
        // Browser storage may be full or unavailable.
    }
};

let state = { movies: readStored(), isRefreshing: true, error: "" };
let loadedAt = 0;
let request = null;
const listeners = new Set();

const update = (changes) => {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// No response or a server error is usually temporary, so try again.
const isTemporary = (error) =>
    !error.response || error.response.status >= 500;

async function fetchWithRetry() {
    const saved = await fetchSavedMovies();
    if (saved) return saved;

    for (let attempt = 0; ; attempt += 1) {
        try {
            return { movies: getMovieArray(await getMovies()), isOld: false };
        } catch (error) {
            if (attempt >= RETRY_DELAYS.length || !isTemporary(error)) throw error;
            await wait(RETRY_DELAYS[attempt]);
        }
    }
}

export function loadMovies() {
    if (request || Date.now() - loadedAt < FRESH_FOR) return;

    update({ isRefreshing: true, error: "" });

    request = fetchWithRetry()
        .then(({ movies: list, isOld }) => {
            const movies = list.map(withFastMedia);

            if (isOld) window.setTimeout(loadMovies, CHECK_AGAIN_AFTER);
            else loadedAt = Date.now();
            store(movies);

            // Keep the same list when nothing changed, so pages don't redraw.
            const isSame = JSON.stringify(movies) === JSON.stringify(state.movies);
            update({ movies: isSame ? state.movies : movies, isRefreshing: false });
        })
        .catch((error) => {
            console.error("Could not load movies:", error);
            update({
                isRefreshing: false,
                error: "We couldn't load the movies. Check your connection and try again.",
            });
        })
        .finally(() => {
            request = null;
        });
}

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

const getSnapshot = () => state;
const NO_MOVIES = [];

export default function useMovies() {
    const { movies, isRefreshing, error } = useSyncExternalStore(
        subscribe,
        getSnapshot
    );

    useEffect(() => {
        loadMovies();
    }, []);

    return {
        movies: movies || NO_MOVIES,
        // Only true when there is nothing to show yet.
        isLoading: !movies && isRefreshing,
        isRefreshing,
        // A failed refresh doesn't matter while an earlier list is showing.
        error: movies ? "" : error,
        retry: loadMovies,
    };
}
