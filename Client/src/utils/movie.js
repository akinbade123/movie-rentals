// Shared helpers for reading movie and subscription API data.
import { API_ORIGIN } from "../config";

// The app stores the login token under "token" (see services/api.js).
export const isUserSignedIn = () => {
    try {
        return Boolean(localStorage.getItem("token")?.trim());
    } catch {
        return false;
    }
};

export const getMovieKey = (movie) =>
    String(movie?._id || movie?.id || movie?.slug || movie?.title || "");

export const getMoviePoster = (movie) => {
    const image =
        movie?.poster ||
        movie?.backdrop ||
        movie?.banner ||
        movie?.image ||
        movie?.heroImage;

    if (!image || typeof image !== "string") return "";

    if (/^(https?:\/\/|data:|blob:)/i.test(image)) return image;

    return `${API_ORIGIN}${image.startsWith("/") ? "" : "/"}${image}`;
};

// Smaller copies of the poster made by the backend, or the original without one.
export const getPosterSmall = (movie) =>
    getMoviePoster(movie?.posterSmall ? { poster: movie.posterSmall } : movie);

// Wide artwork for full-width headers, with the poster as the stand-in.
export const getMovieBackdrop = (movie) =>
    getMoviePoster({
        poster: movie?.backdrop || movie?.banner || movie?.posterLarge || movie?.poster,
    });

// Finds movies by title, genre or director. Title matches come first.
export const searchMovies = (movies, query) => {
    const text = query.trim().toLowerCase();
    if (!text) return [];

    const inTitle = (movie) => String(movie.title || "").toLowerCase().includes(text);
    const inDetails = (movie) =>
        `${getGenres(movie)} ${movie.director || ""}`.toLowerCase().includes(text);

    return [
        ...movies.filter(inTitle),
        ...movies.filter((movie) => !inTitle(movie) && inDetails(movie)),
    ];
};

export const getMovieTrailer = (movie) => {
    const trailer = movie?.trailerUrl || movie?.trailer;

    if (!trailer || typeof trailer !== "string") return "";

    if (/^(https?:\/\/|data:|blob:)/i.test(trailer)) return trailer;

    return `${API_ORIGIN}${trailer.startsWith("/") ? "" : "/"}${trailer}`;
};

export const getGenres = (movie) => {
    if (Array.isArray(movie?.genres)) {
        return movie.genres
            .map((genre) =>
                typeof genre === "string" ? genre : genre?.name || ""
            )
            .filter(Boolean)
            .join(", ");
    }

    if (typeof movie?.genre === "string") return movie.genre;

    return movie?.genre?.name || "";
};

export const getYear = (movie) => {
    if (movie?.releaseYear) return movie.releaseYear;

    if (movie?.releaseDate) {
        const date = new Date(movie.releaseDate);

        if (!Number.isNaN(date.getTime())) {
            return date.getFullYear();
        }
    }

    return null;
};

export const getMovieArray = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.movies)) return data.movies;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.data?.movies)) return data.data.movies;

    return [];
};

export const toList = (value) => {
    if (Array.isArray(value)) {
        return value
            .map((item) =>
                typeof item === "string" ? item : item?.name || ""
            )
            .filter(Boolean);
    }

    if (typeof value === "string" && value.trim()) {
        return value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean);
    }

    return [];
};

// Checks the subscription response returned by the backend.
export const hasValidSubscription = (response) => {
    const data = response?.data ?? response;

    // The backend's subscribed value is calculated using isActive().
    if (data?.subscribed === true) return true;

    const subscription =
        data?.subscription ||
        data?.data?.subscription;

    return Boolean(
        subscription?.status === "active" &&
        subscription?.endDate &&
        new Date(subscription.endDate).getTime() > Date.now()
    );
};
