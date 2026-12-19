
import { useEffect, useRef, useState } from "react";

import {
  Plus,
  Info,
  Volume2,
  VolumeX,
  Star,
  ChevronLeft,
  ChevronRight,
  Play,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { getFeaturedMovies } from "../services/api";
import { API_ORIGIN } from "../config";
import { BRAND } from "../brand";
import Artwork from "./brand/Artwork";

const getMediaUrl = (path) => {
  if (!path || typeof path !== "string") return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(path)) {
    return path;
  }

  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};

const getMoviePoster = (movie) =>
  getMediaUrl(
    movie.poster ||
    movie.backdrop ||
    movie.heroImage ||
    movie.banner ||
    movie.image
  );

const getMovieTrailer = (movie) =>
  getMediaUrl(movie.trailerUrl || movie.trailer);

const getGenreNames = (movie) => {
  if (Array.isArray(movie.genres)) {
    return movie.genres
      .map((genre) =>
        typeof genre === "string" ? genre : genre?.name || ""
      )
      .filter(Boolean)
      .join(" • ");
  }

  if (typeof movie.genre === "string") return movie.genre;
  if (movie.genre?.name) return movie.genre.name;

  return "";
};

function Hero({
  onAddToWatchlist,
  onOpenDetails,
  isSavedToWatchlist,
}) {
  const navigate = useNavigate();

  const [movies, setMovies] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const [showTrailer, setShowTrailer] = useState(false);
  const [muted, setMuted] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  const [localWatchlistOverrides, setLocalWatchlistOverrides] =
    useState({});

  const videoRef = useRef(null);

  // Load featured movies selected by the admin.
  useEffect(() => {
    let cancelled = false;

    async function loadMovies() {
      setIsLoading(true);
      setLoadError("");

      try {
        const data = await getFeaturedMovies();

        if (!Array.isArray(data)) {
          throw new Error(
            "The featured movies API returned an invalid response."
          );
        }

        const featuredMovies = data
          .filter((item) => item && item.title)
          .slice(0, 10);

        if (cancelled) return;

        setMovies(featuredMovies);
        setCurrentSlide(0);

        if (featuredMovies.length === 0) {
          setLoadError(
            "No featured movies have been selected. Select movies in your admin dashboard."
          );
        }
      } catch (error) {
        if (cancelled) return;

        const status = error.response?.status;

        setLoadError(
          status
            ? `Unable to load featured movies. Server status: ${status}.`
            : error.message || "Unable to load featured movies."
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadMovies();

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  const movie = movies[currentSlide] || null;
  const posterSrc = movie ? getMoviePoster(movie) : "";
  const trailerSrc = movie ? getMovieTrailer(movie) : "";

  const movieKey = movie
    ? String(movie._id || movie.id || movie.slug || movie.title)
    : "";

  const hasLocalWatchlistOverride =
    movieKey !== "" &&
    Object.prototype.hasOwnProperty.call(
      localWatchlistOverrides,
      movieKey
    );

  const savedFromParent =
    typeof isSavedToWatchlist === "function"
      ? Boolean(movie && isSavedToWatchlist(movie))
      : Boolean(isSavedToWatchlist);

  const isMovieSavedToWatchlist = hasLocalWatchlistOverride
    ? Boolean(localWatchlistOverrides[movieKey])
    : savedFromParent;

  // Watch on CrownMovie authentication and navigation.
  const handleWatchWithPrime = () => {
    if (!movie) return;

    const movieId = movie._id || movie.id;

    if (!movieId) {
      if (typeof onOpenDetails === "function") {
        onOpenDetails(movie);
      }
      return;
    }

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      localStorage.getItem("x-auth-token");

    const movieDetailsPath = `/movies/${movieId}`;

    if (token) {
      // Existing logged-in user goes directly to Movie Details.
      navigate(movieDetailsPath);
    } else {
      // New visitor goes to account creation/sign-in.
      navigate("/join", {
        state: {
          from: movieDetailsPath,
        },
      });
    }
  };

  // Display the poster first, then show the trailer after four seconds.
  useEffect(() => {
    setShowTrailer(false);
    setShowDetails(false);
    setMuted(true);

    if (!movie || !trailerSrc) return undefined;

    const timer = window.setTimeout(() => {
      setShowTrailer(true);
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [currentSlide, movies, trailerSrc]);

  // Play the trailer when it becomes visible.
  useEffect(() => {
    const video = videoRef.current;

    if (!showTrailer || !video || !trailerSrc) {
      return undefined;
    }

    let active = true;

    async function playVideo() {
      try {
        video.muted = true;
        video.currentTime = 0;
        await video.play();
      } catch {
        if (active) {
          setShowTrailer(false);
        }
      }
    }

    playVideo();

    return () => {
      active = false;
      video.pause();
    };
  }, [showTrailer, currentSlide, trailerSrc]);

  // Stop the trailer after 30 seconds.
  const handleTrailerTimeUpdate = () => {
    const video = videoRef.current;

    if (video && video.currentTime >= 30) {
      video.pause();
      video.currentTime = 0;
      setShowTrailer(false);
    }
  };

  const handleTrailerEnded = () => {
    const video = videoRef.current;

    if (video) {
      video.pause();
      video.currentTime = 0;
    }

    setShowTrailer(false);
  };

  const handleTrailerError = () => {
    setShowTrailer(false);
  };

  const goToSlide = (index) => {
    if (movies.length < 2) return;

    setCurrentSlide((index + movies.length) % movies.length);
  };

  const handleWatchlistClick = async () => {
    if (!movie || !movieKey) return;

    if (typeof onAddToWatchlist === "function") {
      try {
        await onAddToWatchlist(movie);
      } catch {
        // Keep the page working if the watchlist request fails.
      }

      return;
    }

    setLocalWatchlistOverrides((current) => ({
      ...current,
      [movieKey]: !isMovieSavedToWatchlist,
    }));
  };

  const handleDetailsClick = () => {
    if (!movie) return;

    if (typeof onOpenDetails === "function") {
      onOpenDetails(movie);
      return;
    }

    setShowDetails((current) => !current);
  };

  if (isLoading) {
    return (
      <section
        aria-label="Loading featured movies"
        className="mt-[51px] h-[360px] w-full animate-pulse sm:mt-9 bg-[#0d0907] sm:h-[470px] md:h-[500px] lg:h-[540px]"
      />
    );
  }

  if (!movie) {
    return (
      <section className="mt-[51px] flex min-h-[360px] sm:mt-9 w-full items-center justify-center bg-[#0d0907] px-6 text-center text-white">
        <div className="max-w-lg">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-sky-400">
            CrownMovie
          </p>

          <h2 className="text-2xl font-bold">
            Featured movies
          </h2>

          <p className="mt-3 text-sm leading-6 text-gray-400">
            {loadError || "No featured movies available."}
          </p>

          <button
            type="button"
            onClick={() =>
              setRetryCount((count) => count + 1)
            }
            className="mt-5 rounded-md bg-sky-500 px-5 py-2.5 font-semibold transition hover:bg-sky-400"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  const year =
    movie.releaseYear ||
    (movie.releaseDate
      ? new Date(movie.releaseDate).getFullYear()
      : null);

  const genres = getGenreNames(movie);
  const rating = movie.rating;
  const duration = movie.duration;

  return (
    <section
      aria-label="Featured movies"
      className="relative mt-[51px] h-[360px] sm:mt-9 w-full overflow-hidden bg-[#0d0907] text-white sm:h-[470px] md:h-[500px] lg:h-[540px]"
    >
      {/* Full-width poster image */}
      <div
        className={`absolute inset-0 h-full w-full overflow-hidden bg-[#0d0907] transition-opacity duration-700 ${showTrailer ? "opacity-0" : "opacity-100"}`}
      >
        <Artwork
          key={movie._id || movie.id || posterSrc}
          src={posterSrc}
          title={movie.title}
          alt={`${movie.title} poster`}
          showTitle={false}
          loading="eager"
          imgClassName="absolute inset-0 h-full w-full object-cover object-center"
        />
      </div>

      {/* Trailer video */}
      {trailerSrc && (
        <video
          ref={videoRef}
          key={`${movie._id || movie.id || movie.title}-trailer`}
          src={trailerSrc}
          muted={muted}
          playsInline
          preload="metadata"
          onTimeUpdate={handleTrailerTimeUpdate}
          onEnded={handleTrailerEnded}
          onError={handleTrailerError}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${showTrailer
              ? "opacity-100"
              : "pointer-events-none opacity-0"
            }`}
        />
      )}

      {/* Dark cinematic overlays */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0907] via-[#0d0907]/65 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-[#0d0907] via-[#0d0907]/40 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/35 to-transparent" />

      {/* Trailer sound control */}
      {trailerSrc && showTrailer && (
        <button
          type="button"
          onClick={() => {
            const nextMuted = !muted;
            setMuted(nextMuted);

            if (videoRef.current) {
              videoRef.current.muted = nextMuted;
            }
          }}
          aria-label={muted ? "Unmute trailer" : "Mute trailer"}
          className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 backdrop-blur-md transition hover:bg-white/20 sm:right-8 sm:top-8 sm:h-12 sm:w-12"
        >
          {muted ? (
            <VolumeX size={18} />
          ) : (
            <Volume2 size={18} />
          )}
        </button>
      )}

      {/* Previous and next featured movies */}
      {movies.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => goToSlide(currentSlide - 1)}
            aria-label="Previous movie"
            className="absolute left-1 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center transition hover:scale-110 sm:left-3 sm:h-11 sm:w-11"
          >
            <ChevronLeft size={28} />
          </button>

          <button
            type="button"
            onClick={() => goToSlide(currentSlide + 1)}
            aria-label="Next movie"
            className="absolute right-1 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center transition hover:scale-110 sm:right-3 sm:h-11 sm:w-11"
          >
            <ChevronRight size={28} />
          </button>
        </>
      )}

      {/* Mobile movie information */}
      <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:hidden">
        <div className="flex items-center justify-between">
          {movie.director ? (
            <span className="max-w-[65%] truncate text-[10px] font-semibold uppercase tracking-widest text-gray-300">
              {movie.director}
            </span>
          ) : (
            <span />
          )}

          {trailerSrc && showTrailer && (
            <span className="rounded bg-black/50 px-2 py-1 text-[9px] text-white/80">
              Preview
            </span>
          )}
        </div>

        <div className="mb-5 max-w-[78%]">
          <h1 className="break-words font-serif text-2xl font-black uppercase leading-tight tracking-wider text-white drop-shadow-lg">
            {movie.title}
          </h1>

          <div className="mt-2">
            <button
              type="button"
              onClick={handleWatchWithPrime}
              className="inline-flex items-center gap-2 rounded-full bg-crown-gold px-4 py-2 text-xs font-bold text-crown-ink shadow-lg shadow-crown-gold/25 transition active:scale-95"
            >
              <Play size={13} fill="currentColor" />
              <span>Watch now</span>
            </button>
          </div>
        </div>

        <div className="absolute bottom-3 right-3 z-30">
          <span className="rounded border border-white/20 bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
            {movie.rating && Number(movie.rating) < 6
              ? "16+"
              : "18+"}
          </span>
        </div>
      </div>

      {/* Desktop and tablet movie information */}
      <div className="absolute inset-y-0 left-0 z-20 hidden w-full max-w-3xl flex-col justify-center px-7 pb-5 pt-12 sm:flex sm:px-12 sm:pt-14 md:px-14 lg:px-16 xl:px-20">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#f5b81c]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f5b81c]" />
          Featured on CrownMovie
        </p>

        <h1 className="max-w-2xl break-words font-serif text-5xl font-bold leading-[0.98] tracking-tight text-[#fff8e7] drop-shadow-lg md:text-6xl lg:text-7xl">
          {movie.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm font-medium text-white/90 sm:mt-4">
          {year && <span>{year}</span>}

          {year && duration && (
            <span className="text-white/50">•</span>
          )}

          {duration && <span>{duration} min</span>}

          {rating !== undefined &&
            rating !== null &&
            rating !== "" && (
              <>
                <span className="text-white/50">•</span>

                <span className="flex items-center gap-1 text-yellow-400">
                  <Star size={13} fill="currentColor" />
                  {Number.isFinite(Number(rating))
                    ? Number(rating).toFixed(1)
                    : rating}
                </span>
              </>
            )}

          {genres && (
            <>
              <span className="text-white/50">•</span>
              <span>{genres}</span>
            </>
          )}
        </div>

        <p className="mt-3 line-clamp-2 max-w-lg text-base leading-6 text-white/85 drop-shadow-md sm:mt-4">
          {movie.description ||
            "Discover this movie on CrownMovie."}
        </p>

        {/* Additional movie details */}
        {showDetails && (
          <div className="mt-3 max-w-lg rounded-md border border-white/15 bg-black/60 p-3 text-sm text-gray-200 backdrop-blur-md">
            {movie.director && (
              <p>
                <span className="text-gray-400">
                  Director:{" "}
                </span>
                {movie.director}
              </p>
            )}

            {movie.language && (
              <p className="mt-1">
                <span className="text-gray-400">
                  Language:{" "}
                </span>
                {movie.language}
              </p>
            )}

            {movie.description && (
              <p className="mt-2 leading-5">
                {movie.description}
              </p>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-5">
          <button
            type="button"
            onClick={handleWatchWithPrime}
            className="flex min-h-12 items-center gap-3 rounded-full bg-crown-gold py-2.5 pl-3 pr-6 text-crown-ink shadow-xl shadow-crown-gold/25 transition hover:bg-crown-gold-hi active:scale-[0.98]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-crown-ink/90 text-crown-gold">
              <Play size={17} fill="currentColor" />
            </span>

            <span className="text-left">
              <span className="block text-base font-bold leading-5">
                Watch now
              </span>

              <span className="block text-xs font-medium text-crown-ink/75">
                {BRAND.planName} · {BRAND.planPrice} / {BRAND.planPeriod}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={handleWatchlistClick}
            title={
              isMovieSavedToWatchlist
                ? "Remove from Watchlist"
                : "Add to Watchlist"
            }
            aria-label={
              isMovieSavedToWatchlist
                ? "Remove from watchlist"
                : "Add to watchlist"
            }
            aria-pressed={isMovieSavedToWatchlist}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/30 backdrop-blur-md transition hover:border-crown-gold hover:text-crown-gold"
          >
            <Plus
              size={27}
              className={
                isMovieSavedToWatchlist
                  ? "rotate-45 text-sky-300 transition-transform"
                  : "transition-transform"
              }
            />
          </button>

          <button
            type="button"
            onClick={handleDetailsClick}
            title="View movie details"
            aria-label="View movie details"
            aria-expanded={showDetails}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/30 backdrop-blur-md transition hover:border-crown-gold hover:text-crown-gold"
          >
            <Info size={23} />
          </button>
        </div>
      </div>

      {/* Slide indicators */}
      {movies.length > 1 && (
        <div className="absolute bottom-2 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-6 sm:gap-2">
          {movies.map((item, index) => (
            <button
              key={item._id || item.id || index}
              type="button"
              onClick={() => goToSlide(index)}
              aria-label={`Go to ${item.title}`}
              aria-current={
                currentSlide === index ? "true" : undefined
              }
              className={`h-1 rounded-full transition-all duration-300 sm:h-1.5 ${currentSlide === index
                  ? "w-6 bg-crown-gold"
                  : "w-1 bg-white/40 hover:bg-white/80 sm:w-1.5"
                }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default Hero;
