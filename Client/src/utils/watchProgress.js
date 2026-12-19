// Remembers where each movie was stopped, in this browser.
const STORAGE_KEY = "watch-progress";
const MAX_MOVIES = 50;

// Too early or too close to the end to be worth resuming (seconds).
const MIN_POSITION = 30;
const END_MARGIN = 60;

const readAll = () => {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
};

const writeAll = (all) => {
    try {
        const newest = Object.entries(all)
            .sort(([, a], [, b]) => b.savedAt - a.savedAt)
            .slice(0, MAX_MOVIES);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(newest)));
    } catch {
        // Browser storage may be unavailable.
    }
};

export const getProgress = (movieId) => Number(readAll()[movieId]?.time) || 0;

export const saveProgress = (movieId, time, duration) => {
    if (!movieId || !Number.isFinite(duration)) return;

    const all = readAll();

    if (time < MIN_POSITION || time > duration - END_MARGIN) {
        if (!all[movieId]) return;
        delete all[movieId];
    } else {
        all[movieId] = { time: Math.floor(time), savedAt: Date.now() };
    }

    writeAll(all);
};

export const formatTime = (seconds) => {
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = String(total % 60).padStart(2, "0");

    return hours
        ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
        : `${minutes}:${rest}`;
};
