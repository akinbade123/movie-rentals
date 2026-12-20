// On the live site, pictures and trailers are delivered by Cloudflare
// (see worker/index.js). During development they come from the backend.
const useCloudflare = import.meta.env.PROD;

const POSTER = /^\/api\/movies\/([a-f0-9]{24})\/poster\/(small|large)(\?v=[a-f0-9]{10})$/;
const TRAILER = /^https:\/\/[\w-]+\.r2\.dev\/movie_trailers\/([\w-]+\.\w{2,5})$/;

const posterUrl = (path) =>
    path?.replace(POSTER, (_, id, size, version) =>
        `${window.location.origin}/media/posters/${id}/${size}${version}`
    );

const trailerUrl = (url) =>
    url?.replace(TRAILER, (_, name) =>
        `${window.location.origin}/media/trailers/${name}`
    );

export const withFastMedia = (movie) =>
    useCloudflare
        ? {
            ...movie,
            posterSmall: posterUrl(movie.posterSmall),
            posterLarge: posterUrl(movie.posterLarge),
            trailerUrl: trailerUrl(movie.trailerUrl),
        }
        : movie;

// Returns the movie list, and whether it is an earlier copy that Cloudflare
// kept because the backend was slow to answer.
export async function fetchSavedMovies() {
    if (!useCloudflare) return null;

    try {
        const response = await fetch("/media/movies.json");
        if (!response.ok) return null;

        const movies = await response.json();
        return Array.isArray(movies)
            ? { movies, isOld: response.headers.get("x-movies") === "saved" }
            : null;
    } catch {
        return null;
    }
}
