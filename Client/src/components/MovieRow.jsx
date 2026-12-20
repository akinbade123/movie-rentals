
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import {
    ChevronLeft,
    ChevronRight,
    Plus,
    Check,
    VolumeX,
    Volume2,
} from "lucide-react";

import { API_ORIGIN } from "../config";
import Artwork from "./brand/Artwork";
import useWatchlist from "../hooks/useWatchlist";

// Convert backend media values into usable URLs.
function getMediaUrl(value) {
    if (value && typeof value === "object") {
        value =
            value.url ||
            value.path ||
            value.src ||
            value.secure_url ||
            "";
    }

    if (typeof value !== "string" || !value.trim()) {
        return "";
    }

    value = value.trim();

    if (/^(https?:\/\/|data:|blob:)/i.test(value)) {
        return value;
    }

    return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
}

function getMovieId(movie) {
    return String(movie?._id || movie?.id || "");
}

function getMovieKey(movie, index = 0) {
    return String(
        getMovieId(movie) ||
        movie?.slug ||
        `${movie?.title || "movie"}-${index}`
    );
}

function getFirstArtwork(fields = []) {
    for (const field of fields) {
        const url = getMediaUrl(field);
        if (url) return url;
    }

    return "";
}

// Poster artwork for normal cards.
function getPosterArtwork(movie) {
    return getFirstArtwork([
        movie?.poster,
        movie?.posterUrl,
        movie?.image,
        movie?.thumbnail,
        movie?.backdrop,
        movie?.banner,
        movie?.heroImage,
    ]);
}

// Landscape artwork for expanded cards.
function getBackdropArtwork(movie) {
    return getFirstArtwork([
        movie?.backdrop,
        movie?.banner,
        movie?.heroImage,
        movie?.image,
        movie?.posterSmall,
        movie?.poster,
        movie?.posterUrl,
    ]);
}

function getPreviewVideo(movie) {
    return getMediaUrl(
        movie?.previewVideoUrl ||
        movie?.trailerUrl ||
        movie?.trailerFile ||
        movie?.trailer
    );
}

function getMovieYear(movie) {
    if (movie?.releaseYear || movie?.year) {
        return movie.releaseYear || movie.year;
    }

    if (!movie?.releaseDate) return "";

    const date = new Date(movie.releaseDate);

    return Number.isNaN(date.getTime())
        ? ""
        : date.getFullYear();
}

function getMovieDuration(movie) {
    if (!movie?.duration) return "";

    if (typeof movie.duration === "string") {
        return movie.duration;
    }

    const minutes = Number(movie.duration);

    if (!Number.isFinite(minutes) || minutes <= 0) {
        return "";
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    if (!hours) return `${remaining} min`;

    return remaining
        ? `${hours} h ${remaining} min`
        : `${hours} h`;
}

function getMovieGenres(movie) {
    if (Array.isArray(movie?.genres)) {
        return movie.genres
            .map((genre) =>
                typeof genre === "string"
                    ? genre
                    : genre?.name || genre?.title
            )
            .filter(Boolean)
            .join(", ");
    }

    if (typeof movie?.genre === "string") {
        return movie.genre;
    }

    return movie?.genre?.name || "";
}

function getMovieRating(movie) {
    const value =
        movie?.imdbRating ??
        movie?.userRating ??
        movie?.rating;

    if (value === null || value === undefined || value === "") {
        return "";
    }

    const rating = Number(value);

    return Number.isFinite(rating) &&
        rating > 0 &&
        rating <= 10
        ? rating.toFixed(1)
        : "";
}

function getMovieLink(movie) {
    const id = getMovieId(movie);

    if (id) return `/movies/${id}`;

    if (movie?.slug) {
        return `/movies/${movie.slug}`;
    }

    return null;
}

// ==========================================
// MAIN MOVIE ROW
// ==========================================

function MovieRow({ title = "Movies", movies = [] }) {
    const rowRef = useRef(null);
    const cardRefs = useRef({});

    const openTimerRef = useRef(null);
    const closeTimerRef = useRef(null);

    const [hoveredKey, setHoveredKey] = useState("");
    const [isMuted, setIsMuted] = useState(true);
    const { isSaved, toggle } = useWatchlist();

    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const clearOpenTimer = useCallback(() => {
        if (openTimerRef.current !== null) {
            clearTimeout(openTimerRef.current);
            openTimerRef.current = null;
        }
    }, []);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    const closePreview = useCallback(() => {
        clearOpenTimer();
        clearCloseTimer();
        setHoveredKey("");
    }, [clearOpenTimer, clearCloseTimer]);

    // Open expanded card on desktop.
    const handleMouseEnter = useCallback(
        (key) => {
            if (
                typeof window === "undefined" ||
                window.innerWidth < 768 ||
                !window.matchMedia("(hover: hover)").matches
            ) {
                return;
            }

            clearOpenTimer();
            clearCloseTimer();

            openTimerRef.current = setTimeout(() => {
                setHoveredKey(key);
            }, 220);
        },
        [clearOpenTimer, clearCloseTimer]
    );

    const scheduleClose = useCallback(() => {
        clearOpenTimer();
        clearCloseTimer();

        closeTimerRef.current = setTimeout(() => {
            setHoveredKey("");
        }, 180);
    }, [clearOpenTimer, clearCloseTimer]);

    // Update carousel arrow states.
    const updateScrollControls = useCallback(() => {
        const row = rowRef.current;

        if (!row) return;

        const maxScroll = row.scrollWidth - row.clientWidth;

        setCanScrollLeft(row.scrollLeft > 2);

        setCanScrollRight(
            maxScroll > 2 &&
            row.scrollLeft < maxScroll - 2
        );
    }, []);

    useEffect(() => {
        const row = rowRef.current;

        if (!row) return;

        updateScrollControls();

        const handleResize = () => {
            if (window.innerWidth < 768) {
                setHoveredKey("");
            }

            updateScrollControls();
        };

        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(updateScrollControls)
                : null;

        if (observer) {
            observer.observe(row);

            Object.values(cardRefs.current).forEach((card) => {
                if (card) observer.observe(card);
            });
        }

        row.addEventListener(
            "scroll",
            updateScrollControls,
            { passive: true }
        );

        window.addEventListener("resize", handleResize);

        return () => {
            observer?.disconnect();

            row.removeEventListener(
                "scroll",
                updateScrollControls
            );

            window.removeEventListener("resize", handleResize);
        };
    }, [movies.length, updateScrollControls]);

    // Keep an expanded card inside the visible row area.
    useLayoutEffect(() => {
        if (!hoveredKey) return;

        const row = rowRef.current;
        const card = cardRefs.current[hoveredKey];

        if (!row || !card) return;

        // Measure once the card has finished growing, so its full width counts.
        const keepInView = (event) => {
            if (event.target !== card || event.propertyName !== "width") return;

            const rowRect = row.getBoundingClientRect();
            const cardRect = card.getBoundingClientRect();

            const rightOverflow = cardRect.right - rowRect.right + 12;
            const leftOverflow = rowRect.left - cardRect.left + 12;

            if (rightOverflow > 0) {
                row.scrollBy({
                    left: rightOverflow,
                    behavior: "smooth",
                });
            } else if (leftOverflow > 0) {
                row.scrollBy({
                    left: -leftOverflow,
                    behavior: "smooth",
                });
            }
        };

        card.addEventListener("transitionend", keepInView);

        return () => card.removeEventListener("transitionend", keepInView);
    }, [hoveredKey]);

    // Scroll the movie row.
    const scrollRow = (direction) => {
        closePreview();

        const row = rowRef.current;

        if (!row) return;

        row.scrollBy({
            left: direction * Math.max(row.clientWidth * 0.8, 220),
            behavior: "smooth",
        });
    };

    // Add or remove movie from watchlist.
    const toggleWatchlist = (event, movieId) => {
        event.preventDefault();
        event.stopPropagation();

        if (!movieId) return;

        toggle(movieId).catch(() => {
            // The store already reverted the button state.
        });
    };

    // Clear timers on unmount.
    useEffect(() => {
        return () => {
            clearOpenTimer();
            clearCloseTimer();
        };
    }, [clearOpenTimer, clearCloseTimer]);

    if (!Array.isArray(movies) || movies.length === 0) {
        return null;
    }

    return (
        <section
            className="group/row relative w-full py-3 sm:py-4 lg:py-5"
            aria-label={title}
            onMouseLeave={scheduleClose}
        >
            {/* ROW HEADING */}

            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-12">
                <h2 className="min-w-0 truncate pb-1 font-display text-3xl font-bold leading-none text-crown-cream sm:text-4xl">
                    {title}
                </h2>

                {/* ARROWS, shown only when the row scrolls */}

                <div className={`flex-none items-center gap-1 ${canScrollLeft || canScrollRight ? "flex" : "hidden"}`}>
                    <button
                        type="button"
                        onClick={() => scrollRow(-1)}
                        disabled={!canScrollLeft}
                        aria-label={`Slide ${title} left`}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-white hover:bg-crown-raised disabled:opacity-30"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <button
                        type="button"
                        onClick={() => scrollRow(1)}
                        disabled={!canScrollRight}
                        aria-label={`Slide ${title} right`}
                        className="flex h-10 w-10 items-center justify-center rounded-md text-white hover:bg-crown-raised disabled:opacity-30"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            {/* MOVIE ROW */}

            <div className="relative">

                <div
                    ref={rowRef}
                    className="flex items-stretch gap-3 overflow-x-auto overscroll-x-contain px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4 sm:px-6 lg:px-12"
                >
                    {movies.map((movie, index) => {
                        const key = getMovieKey(movie, index);

                        const movieId = getMovieId(movie);
                        const movieLink = getMovieLink(movie);

                        const originalPoster = getPosterArtwork(movie);
                        const posterArtwork =
                            getMediaUrl(movie.posterSmall) || originalPoster;
                        const backdropArtwork = getBackdropArtwork(movie);
                        const previewVideo = getPreviewVideo(movie);

                        const mobileArtwork =
                            backdropArtwork || posterArtwork;

                        const isExpanded = hoveredKey === key;
                        const inWatchlist = isSaved(movieId);

                        const badge =
                            movie.newLabel ||
                            (movie.isNew ? "New" : "") ||
                            movie.badge ||
                            "";

                        const year = getMovieYear(movie);
                        const duration = getMovieDuration(movie);
                        const rating = getMovieRating(movie);
                        const genres = getMovieGenres(movie);

                        const overview =
                            movie.overview ||
                            movie.description ||
                            "";

                        return (
                            <div
                                key={key}
                                ref={(element) => {
                                    if (element) {
                                        cardRefs.current[key] = element;
                                    } else {
                                        delete cardRefs.current[key];
                                    }
                                }}
                                onMouseEnter={() => handleMouseEnter(key)}
                                onMouseLeave={scheduleClose}
                                className={`relative h-[210px] flex-none transition-[width] duration-300 ease-out sm:h-[240px] lg:h-[300px] ${isExpanded
                                    ? "w-[360px] sm:w-[426px] lg:w-[533px]"
                                    : "w-[140px] sm:w-[160px] lg:w-[200px]"
                                    }`}
                            >
                                {isExpanded ? (
                                    /* EXPANDED DESKTOP CARD */

                                    <div className="relative h-full w-full overflow-hidden rounded bg-crown-ink">
                                        <div className="absolute inset-0">
                                            <Artwork
                                                src={backdropArtwork || posterArtwork}
                                                fallbackSrc={originalPoster}
                                                blur={movie.posterBlur}
                                                title={movie.title || "Movie"}
                                                showTitle={false}
                                            />
                                        </div>

                                        {previewVideo && (
                                            <video
                                                key={previewVideo}
                                                src={previewVideo}
                                                autoPlay
                                                loop
                                                muted={isMuted}
                                                playsInline
                                                preload="metadata"
                                                poster={backdropArtwork || undefined}
                                                className="absolute inset-0 h-full w-full object-cover"
                                            />
                                        )}

                                        <div className="absolute inset-0 bg-linear-to-t from-crown-ink via-crown-ink/50 to-transparent" />

                                        {/* CLICKABLE PREVIEW */}

                                        {movieLink && (
                                            <Link
                                                to={movieLink}
                                                aria-label={`Open ${movie.title || "movie"} details`}
                                                className="absolute inset-0 z-10 rounded focus-visible:-outline-offset-2"
                                            >
                                                <span className="sr-only">
                                                    Open movie details
                                                </span>
                                            </Link>
                                        )}

                                        {/* MOVIE INFORMATION */}

                                        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4">

                                            <h3 className="line-clamp-1 font-display text-4xl font-bold leading-none text-white">
                                                {movie.title || "Untitled movie"}
                                            </h3>

                                            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-300">
                                                {rating && (
                                                    <span>{rating} out of 10</span>
                                                )}

                                                {year && <span>{year}</span>}

                                                {duration && <span>{duration}</span>}

                                                {(movie.contentRating || movie.ageRating) && (
                                                    <span className="font-semibold text-white">
                                                        {movie.contentRating || movie.ageRating}
                                                    </span>
                                                )}
                                            </div>

                                            {genres && (
                                                <p className="mt-0.5 line-clamp-1 text-sm text-gray-300">
                                                    {genres}
                                                </p>
                                            )}

                                            {overview && (
                                                <p className="mt-1 line-clamp-2 text-sm leading-5 text-gray-200">
                                                    {overview}
                                                </p>
                                            )}
                                        </div>

                                        {/* WATCHLIST BUTTON */}

                                        {movieId && (
                                            <button
                                                type="button"
                                                onClick={(event) =>
                                                    toggleWatchlist(event, movieId)
                                                }
                                                aria-label={
                                                    inWatchlist
                                                        ? "Remove from watchlist"
                                                        : "Add to watchlist"
                                                }
                                                className="pointer-events-auto absolute right-3 top-3 z-30 flex h-10 w-10 items-center justify-center rounded-md bg-crown-ink text-white hover:bg-crown-line"
                                            >
                                                {inWatchlist ? (
                                                    <Check size={18} />
                                                ) : (
                                                    <Plus size={20} />
                                                )}
                                            </button>
                                        )}

                                        {/* MUTE BUTTON */}

                                        {previewVideo && (
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.preventDefault();
                                                    event.stopPropagation();
                                                    setIsMuted((value) => !value);
                                                }}
                                                aria-label={
                                                    isMuted
                                                        ? "Unmute preview"
                                                        : "Mute preview"
                                                }
                                                className="pointer-events-auto absolute right-3 top-15 z-30 flex h-10 w-10 items-center justify-center rounded-md bg-crown-ink text-white hover:bg-crown-line"
                                            >
                                                {isMuted ? (
                                                    <VolumeX size={16} />
                                                ) : (
                                                    <Volume2 size={16} />
                                                )}
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    /* NORMAL CARD */

                                    movieLink ? (
                                        <Link
                                            to={movieLink}
                                            aria-label={`View ${movie.title || "movie"} details`}
                                            className="relative block h-full w-full overflow-hidden rounded bg-crown-surface focus-visible:-outline-offset-2"
                                        >
                                            <Artwork
                                                src={posterArtwork || mobileArtwork}
                                                fallbackSrc={originalPoster}
                                                blur={movie.posterBlur}
                                                title={movie.title || "Movie"}
                                            />

                                            {badge && (
                                                <span className="absolute left-0 top-0 max-w-[85%] truncate rounded-br bg-crown-coral px-2 py-1 text-sm font-bold leading-4 text-crown-ink">
                                                    {badge}
                                                </span>
                                            )}
                                        </Link>
                                    ) : (
                                        <div className="relative h-full w-full overflow-hidden rounded bg-crown-surface">
                                            <Artwork
                                                src={posterArtwork}
                                                title={movie.title || "Movie"}
                                            />
                                        </div>
                                    )
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}

export default MovieRow;
