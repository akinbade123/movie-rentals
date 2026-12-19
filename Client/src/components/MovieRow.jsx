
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
    ShoppingBag,
    Star,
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
            .join(" • ");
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

function isIncludedWithPrime(movie) {
    return (
        movie?.isPrime === true ||
        movie?.isIncluded === true ||
        movie?.includedWithPrime === true
    );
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

        const frame = requestAnimationFrame(() => {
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
        });

        return () => cancelAnimationFrame(frame);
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

            <div className="mb-2 flex items-center justify-between gap-3 px-4 sm:mb-3 sm:px-7 lg:px-12">
                <h2 className="flex min-w-0 items-center gap-3 truncate font-display text-lg font-bold leading-6 text-white sm:text-2xl">
                    <span className="h-5 w-1.5 shrink-0 rounded-full bg-linear-to-b from-crown-gold to-crown-clay" aria-hidden="true" />
                    {title}
                </h2>

                {/* MOBILE ARROWS */}

                <div className="flex flex-none items-center gap-2 md:hidden">
                    <button
                        type="button"
                        onClick={() => scrollRow(-1)}
                        disabled={!canScrollLeft}
                        aria-label={`Slide ${title} left`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0d0907] text-white transition hover:bg-[#4b3f36] disabled:opacity-30"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <button
                        type="button"
                        onClick={() => scrollRow(1)}
                        disabled={!canScrollRight}
                        aria-label={`Slide ${title} right`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0d0907] text-white transition hover:bg-[#4b3f36] disabled:opacity-30"
                    >
                        <ChevronRight size={20} />
                    </button>
                </div>
            </div>

            {/* MOVIE ROW */}

            <div className="relative">
                {/* DESKTOP LEFT ARROW */}

                <button
                    type="button"
                    onClick={() => scrollRow(-1)}
                    disabled={!canScrollLeft}
                    aria-label={`Scroll ${title} left`}
                    className="absolute left-0 top-1/2 z-30 hidden h-28 w-10 -translate-y-1/2 items-center justify-center rounded-r bg-[#0d0907]/95 text-white opacity-0 shadow-xl transition-opacity hover:bg-[#4b3f36] group-hover/row:opacity-100 disabled:pointer-events-none md:flex"
                >
                    <ChevronLeft size={28} />
                </button>

                <div
                    ref={rowRef}
                    className="flex items-stretch gap-3 overflow-x-auto overscroll-x-contain px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4 sm:px-7 sm:py-5 md:gap-3 lg:gap-3 lg:px-12 xl:gap-4"
                >
                    {movies.map((movie, index) => {
                        const key = getMovieKey(movie, index);

                        const movieId = getMovieId(movie);
                        const movieLink = getMovieLink(movie);

                        const posterArtwork = getPosterArtwork(movie);
                        const backdropArtwork = getBackdropArtwork(movie);
                        const previewVideo = getPreviewVideo(movie);

                        const mobileArtwork =
                            backdropArtwork || posterArtwork;

                        const isExpanded = hoveredKey === key;
                        const inWatchlist = isSaved(movieId);
                        const included = isIncludedWithPrime(movie);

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
                                className={`
                                    relative h-full flex-none snap-start
                                    transition-[flex-basis,width] duration-500 ease-in-out
                                    w-[72vw] max-w-[280px]
                                    sm:max-w-none
                                    sm:flex-[0_0_calc((100%_-_16px)_/_2)]
                                    md:h-[230px]
                                    md:flex-[0_0_calc((100%_-_24px)_/_3)]
                                    lg:h-[260px]
                                    lg:flex-[0_0_calc((100%_-_36px)_/_4)]
                                    xl:h-[290px]
                                    xl:flex-[0_0_calc((100%_-_80px)_/_6)]
                                    2xl:h-[320px]
                                    ${isExpanded
                                        ? `
                                                md:flex-[0_0_calc((200%_-_48px)_/_3_+_12px)]
                                                lg:flex-[0_0_calc((200%_-_72px)_/_4_+_12px)]
                                                xl:flex-[0_0_calc((200%_-_160px)_/_6_+_16px)]
                                            `
                                        : ""
                                    }
                                `}
                            >
                                {isExpanded ? (
                                    /* EXPANDED DESKTOP CARD */

                                    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#0d0907] shadow-2xl shadow-black/60 ring-1 ring-crown-gold/30">
                                        <div className="absolute inset-0">
                                            <Artwork
                                                src={backdropArtwork || posterArtwork}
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

                                        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0907]/95 via-[#0d0907]/55 to-transparent" />

                                        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0907]/90 via-transparent to-black/10" />

                                        {/* CLICKABLE PREVIEW */}

                                        {movieLink && (
                                            <Link
                                                to={movieLink}
                                                aria-label={`Open ${movie.title || "movie"} details`}
                                                className="absolute inset-0 z-10 rounded-[4px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5b81c]"
                                            >
                                                <span className="sr-only">
                                                    Open movie details
                                                </span>
                                            </Link>
                                        )}

                                        {/* MOVIE INFORMATION */}

                                        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-4">
                                            {included && (
                                                <span className="mb-2 inline-flex items-center gap-1.5 rounded-[3px] bg-[#0d0907]/85 px-2 py-1 text-[10px] font-semibold text-white">
                                                    <ShoppingBag
                                                        size={12}
                                                        className="text-[#FFD62C]"
                                                    />
                                                    Included with Crown Pass
                                                </span>
                                            )}

                                            <h3 className="line-clamp-1 text-base font-bold text-white sm:text-lg">
                                                {movie.title || "Untitled movie"}
                                            </h3>

                                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#d8c9b9] sm:text-xs">
                                                {rating && (
                                                    <span className="inline-flex items-center gap-1 font-bold text-[#FFD62C]">
                                                        <Star
                                                            size={11}
                                                            fill="currentColor"
                                                        />
                                                        {rating}
                                                    </span>
                                                )}

                                                {year && <span>{year}</span>}

                                                {duration && <span>{duration}</span>}

                                                {(movie.contentRating || movie.ageRating) && (
                                                    <span className="rounded-[2px] border border-white/40 px-1 py-0.5">
                                                        {movie.contentRating || movie.ageRating}
                                                    </span>
                                                )}
                                            </div>

                                            {genres && (
                                                <p className="mt-1 line-clamp-1 text-[10px] text-[#c9b8a6] sm:text-[11px]">
                                                    {genres}
                                                </p>
                                            )}

                                            {overview && (
                                                <p className="mt-1 line-clamp-2 max-w-[95%] text-[10px] leading-relaxed text-[#d8c9b9] sm:text-[11px]">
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
                                                className="pointer-events-auto absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/40 bg-[#0d0907]/80 text-white shadow-lg transition hover:border-white hover:bg-white hover:text-[#0d0907]"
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
                                                className="pointer-events-auto absolute right-3 top-14 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-[#0d0907]/80 text-white transition hover:bg-white/20"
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
                                            className="group/card relative block aspect-video w-full overflow-hidden rounded-xl border border-white/5 bg-[#1d160f] shadow-lg shadow-black/40 transition duration-300 hover:border-crown-gold/40 md:aspect-auto md:h-full"
                                        >
                                            <Artwork
                                                src={posterArtwork || mobileArtwork}
                                                title={movie.title || "Movie"}
                                                imgClassName="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                                            />

                                            {badge && (
                                                <span className="absolute right-0 top-0 max-w-[85%] truncate rounded-bl-[3px] bg-white px-2 py-1 text-[10px] font-bold uppercase leading-3 text-[#0d0907]">
                                                    {badge}
                                                </span>
                                            )}

                                            {included && (
                                                <span
                                                    title="Included with Crown Pass"
                                                    className="absolute bottom-2 left-2 flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#FFD62C] text-[#0d0907]"
                                                >
                                                    <ShoppingBag size={13} />
                                                </span>
                                            )}
                                        </Link>
                                    ) : (
                                        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#1d160f] md:aspect-auto md:h-full">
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

                {/* DESKTOP RIGHT ARROW */}

                <button
                    type="button"
                    onClick={() => scrollRow(1)}
                    disabled={!canScrollRight}
                    aria-label={`Scroll ${title} right`}
                    className="absolute right-0 top-1/2 z-30 hidden h-28 w-10 -translate-y-1/2 items-center justify-center rounded-l bg-[#0d0907]/95 text-white opacity-0 shadow-xl transition-opacity hover:bg-[#4b3f36] group-hover/row:opacity-100 disabled:pointer-events-none md:flex"
                >
                    <ChevronRight size={28} />
                </button>
            </div>
        </section>
    );
}

export default MovieRow;
