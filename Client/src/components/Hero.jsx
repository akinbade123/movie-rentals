import { useCallback, useEffect, useRef, useState } from "react";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Pause,
  Play,
  Plus,
  Volume2,
  VolumeX,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { API_ORIGIN } from "../config";
import { BRAND } from "../brand";
import Artwork from "./brand/Artwork";

// Slider timing: milliseconds, except the trailer limit in seconds.
const PICTURE_TIME = 3000;
const SLIDE_TIME = 8000;
const AFTER_TRAILER_TIME = 800;
const TRAILER_LIMIT = 30;
// Skip a trailer that still hasn't started after this long.
const TRAILER_WAIT = 10000;

const FIRST_SLIDE = { index: 0, previous: null, direction: 1, phase: "picture" };

const HERO_SIZE =
  "h-[min(165vw,84svh)] min-h-[570px] w-full md:h-[clamp(540px,48vw,820px)]";

const roundButton =
  "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-crown-line/80 text-white hover:bg-white hover:text-crown-ink";

const stageButton =
  "flex h-12 w-12 items-center justify-center rounded-full border border-white/50 bg-crown-ink/60 text-white hover:border-white hover:bg-crown-ink";

const arrowButton =
  "absolute inset-y-0 z-10 hidden w-16 items-center justify-center text-white/60 hover:text-white focus-visible:-outline-offset-4 md:flex";

const getMediaUrl = (path) => {
  if (!path || typeof path !== "string") return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(path)) {
    return path;
  }

  return `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
};

// Wide artwork suits the slider best; the poster is the stand-in.
const getHeroImage = (movie) =>
  getMediaUrl(
    movie.backdrop ||
    movie.banner ||
    movie.heroImage ||
    movie.posterLarge ||
    movie.poster ||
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
      .join(", ");
  }

  if (typeof movie.genre === "string") return movie.genre;
  if (movie.genre?.name) return movie.genre.name;

  return "";
};

function Hero({
  movies,
  isLoading,
  onAddToWatchlist,
  onOpenDetails,
  isSavedToWatchlist,
}) {
  const navigate = useNavigate();

  // phase goes picture -> trailer -> finished, then the next movie slides in.
  const [slide, setSlide] = useState(FIRST_SLIDE);
  // Index of the slide whose picture has finished loading.
  const [readySlide, setReadySlide] = useState(null);
  const [muted, setMuted] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [isHeld, setIsHeld] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  // Index of the slide whose trailer has really started playing.
  const [playingSlide, setPlayingSlide] = useState(null);

  const [localWatchlistOverrides, setLocalWatchlistOverrides] =
    useState({});

  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const touchStartRef = useRef(null);

  const { index: currentSlide, phase } = slide;
  const movie = movies[currentSlide] || null;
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

  // Once this picture is showing, get the next one ready.
  const isPictureReady = readySlide === currentSlide;

  useEffect(() => {
    const next = movies[(currentSlide + 1) % movies.length];
    const src = isPictureReady && next ? getHeroImage(next) : "";
    if (src) new Image().src = src;
  }, [movies, currentSlide, isPictureReady]);

  // Small copies of every slide, so even a quick swipe never shows a blank one.
  useEffect(() => {
    movies.forEach((item) => {
      const src = getMediaUrl(item.posterSmall);
      if (src) new Image().src = src;
    });
  }, [movies]);

  const goToSlide = useCallback(
    (index, direction) => {
      setSlide((current) => {
        const next = (index + movies.length) % movies.length;
        if (movies.length < 2 || next === current.index) return current;

        return {
          index: next,
          previous: current.index,
          direction,
          phase: "picture",
        };
      });
      setPlayingSlide(null);
    },
    [movies.length]
  );

  const goNext = useCallback(
    () => goToSlide(currentSlide + 1, 1),
    [goToSlide, currentSlide]
  );

  const goPrevious = () => goToSlide(currentSlide - 1, -1);

  const setPhase = useCallback((phase) => {
    setSlide((current) => ({ ...current, phase }));
  }, []);

  // Pause everything while the slider is scrolled away or the tab is hidden.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    let inView = true;
    const update = () => setIsVisible(inView && !document.hidden);

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        update();
      },
      { threshold: 0.35 }
    );

    observer.observe(section);
    document.addEventListener("visibilitychange", update);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [movies.length]);

  // Picture first, then the trailer, then the next movie.
  useEffect(() => {
    if (!isVisible || isPaused || phase === "trailer") {
      return undefined;
    }

    if (phase === "picture" && trailerSrc) {
      const timer = window.setTimeout(() => setPhase("trailer"), PICTURE_TIME);
      return () => window.clearTimeout(timer);
    }

    // Don't move on while someone is reading or using the buttons.
    if (isHeld || movies.length < 2) return undefined;

    const timer = window.setTimeout(
      goNext,
      phase === "finished" ? AFTER_TRAILER_TIME : SLIDE_TIME
    );
    return () => window.clearTimeout(timer);
  }, [isVisible, isPaused, isHeld, phase, trailerSrc, movies.length, goNext, setPhase]);

  // Move on if the trailer is too slow to start.
  useEffect(() => {
    if (
      !isVisible ||
      isPaused ||
      phase !== "trailer" ||
      playingSlide === currentSlide
    ) {
      return undefined;
    }

    const timer = window.setTimeout(() => setPhase("finished"), TRAILER_WAIT);
    return () => window.clearTimeout(timer);
  }, [isVisible, isPaused, phase, playingSlide, currentSlide, setPhase]);

  // Play the trailer while it is showing.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || phase !== "trailer" || !isVisible || isPaused) {
      return undefined;
    }

    let active = true;

    video.play().catch(() => {
      if (!active) return;

      // Browsers can refuse sound, so try again silently before giving up.
      video.muted = true;
      setMuted(true);
      video.play().catch(() => {
        if (active) setPhase("finished");
      });
    });

    return () => {
      active = false;
      video.pause();
    };
  }, [phase, currentSlide, isVisible, isPaused, setPhase]);

  const handleTrailerTimeUpdate = (event) => {
    if (event.currentTarget.currentTime >= TRAILER_LIMIT) setPhase("finished");
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") goNext();
    if (event.key === "ArrowLeft") goPrevious();
  };

  const handleTouchStart = (event) => {
    touchStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;

    const x = event.changedTouches[0].clientX - start.x;
    const y = event.changedTouches[0].clientY - start.y;

    // Only a clear sideways swipe changes the movie.
    if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y)) return;
    if (x < 0) goNext();
    else goPrevious();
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

  if (isLoading) {
    return (
      <section
        data-loading
        aria-label="Loading featured movies"
        className={`${HERO_SIZE} flex flex-col justify-end px-4 pb-12 sm:px-6 md:justify-center lg:px-20`}
      >
        <div aria-hidden="true" className="max-w-xl motion-safe:animate-pulse">
          <div className="h-16 w-4/5 rounded bg-crown-surface lg:h-20" />
          <div className="mt-5 h-5 w-2/5 rounded bg-crown-surface" />
          <div className="mt-6 flex gap-3">
            <div className="h-14 w-44 rounded-md bg-crown-surface" />
            <div className="h-14 w-14 rounded-full bg-crown-surface" />
            <div className="h-14 w-14 rounded-full bg-crown-surface" />
          </div>
          <div className="mt-6 h-5 w-4/5 rounded bg-crown-surface" />
        </div>
      </section>
    );
  }

  // Nothing is featured: leave room for the menu and go straight to the rows.
  if (!movie) return <div className="h-24 lg:h-16" />;

  const isTrailerShowing = phase === "trailer" && playingSlide === currentSlide;

  const renderSlide = (index) => {
    const item = movies[index];
    const isActive = index === currentSlide;
    const isSliding = slide.previous !== null;
    const hasWideImage = Boolean(item.backdrop);
    const year =
      item.releaseYear ||
      (item.releaseDate ? new Date(item.releaseDate).getFullYear() : null);
    const rating = Number(item.rating);
    const genres = getGenreNames(item);

    return (
      <div
        key={item._id || item.id || item.title}
        inert={!isActive}
        onAnimationEnd={(event) => {
          // Ignore animations that bubble up from inside the slide.
          if (isActive && event.target === event.currentTarget) {
            setSlide((current) => ({ ...current, previous: null }));
          }
        }}
        style={{ "--hero-direction": slide.direction }}
        className={`absolute inset-0 ${isSliding ? (isActive ? "hero-slide-in" : "hero-slide-out") : ""}`}
      >
        {/* Posters are tall, so on wide screens they fill the right side only. */}
        <div
          className={`absolute inset-y-0 right-0 w-full ${hasWideImage ? "" : "md:w-[62%] md:mask-l-from-45% md:mask-l-to-94%"}`}
        >
          <Artwork
            src={getHeroImage(item)}
            fallbackSrc={getMediaUrl(item.poster)}
            blur={hasWideImage ? undefined : item.posterBlur}
            preview={hasWideImage ? undefined : getMediaUrl(item.posterSmall)}
            onLoad={() => setReadySlide(index)}
            title={item.title}
            alt=""
            showTitle={false}
            loading="eager"
            imgClassName={`h-full w-full object-cover ${hasWideImage ? "object-center" : "object-[50%_35%]"}`}
          />
        </div>

        {isActive && trailerSrc && (
          <video
            ref={videoRef}
            // The picture comes first, so the trailer doesn't slow it down.
            src={isPictureReady || phase !== "picture" ? trailerSrc : undefined}
            muted={muted}
            playsInline
            preload="auto"
            onPlaying={() => setPlayingSlide(index)}
            onTimeUpdate={handleTrailerTimeUpdate}
            onEnded={() => setPhase("finished")}
            onError={() => setPhase("finished")}
            className={`absolute inset-0 h-full w-full bg-crown-ink object-cover transition-opacity duration-700 ${isTrailerShowing ? "opacity-100" : "opacity-0"}`}
          />
        )}

        {/* Shading that keeps the text readable over any picture or trailer */}
        <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-crown-ink from-5% via-crown-ink/55 via-35% to-transparent to-65% md:block" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4/5 bg-linear-to-t from-crown-ink from-10% via-crown-ink/75 via-45% to-transparent md:h-2/5 md:via-crown-ink/40" />

        <div className="absolute inset-0 mx-auto flex w-full max-w-[1800px] flex-col justify-end px-4 pb-12 sm:px-6 md:justify-center md:px-20 md:pb-8 md:pt-24 lg:pt-16">
          <div
            className="max-w-xl"
            onMouseEnter={() => setIsHeld(true)}
            onMouseLeave={() => setIsHeld(false)}
          >
            <h1 className="line-clamp-3 break-words pb-1 font-display text-6xl font-extrabold leading-[0.88] text-white sm:text-7xl lg:text-8xl">
              {item.title}
            </h1>

            <p className="mt-3 flex items-center gap-2 font-semibold text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-crown-coral text-crown-ink">
                <Check size={14} strokeWidth={3.5} />
              </span>
              Included with {BRAND.planName}
            </p>

            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={handleWatchWithPrime}
                className="inline-flex min-h-14 items-center gap-3 rounded-md bg-crown-coral px-7 text-lg font-bold text-crown-ink hover:bg-crown-coral-hi"
              >
                <Play size={20} fill="currentColor" />
                Watch now
              </button>

              <button
                type="button"
                onClick={handleWatchlistClick}
                aria-label={isActive && isMovieSavedToWatchlist ? "Remove from My List" : "Add to My List"}
                title={isActive && isMovieSavedToWatchlist ? "Remove from My List" : "Add to My List"}
                className={roundButton}
              >
                {isActive && isMovieSavedToWatchlist ? <Check size={24} /> : <Plus size={26} />}
              </button>

              <button
                type="button"
                onClick={() => onOpenDetails?.(item)}
                aria-label={`More about ${item.title}`}
                title="Details"
                className={roundButton}
              >
                <Info size={24} />
              </button>
            </div>

            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-gray-200">
              {year && <span>{year}</span>}
              {item.duration && <span>{item.duration} min</span>}
              {rating > 0 && <span>{rating.toFixed(1)} out of 10</span>}
              {genres && <span className="hidden sm:inline">{genres}</span>}
            </p>

            {item.description && (
              <p className="mt-2 line-clamp-2 max-w-[50ch] text-lg leading-7 text-gray-100">
                {item.description}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Featured movies"
      aria-roledescription="carousel"
      onKeyDown={handleKeyDown}
      onFocus={(event) => setIsHeld(event.target.matches(":focus-visible"))}
      onBlur={() => setIsHeld(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`${HERO_SIZE} group/hero relative touch-pan-y overflow-hidden bg-crown-ink text-white`}
    >
      {slide.previous !== null && renderSlide(slide.previous)}
      {renderSlide(currentSlide)}

      {movies.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrevious}
            aria-label="Previous movie"
            className={`${arrowButton} left-0`}
          >
            <ChevronLeft size={40} />
          </button>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next movie"
            className={`${arrowButton} right-0`}
          >
            <ChevronRight size={40} />
          </button>

          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2">
            {movies.map((item, index) => (
              <button
                key={item._id || item.id || index}
                type="button"
                onClick={() => goToSlide(index, index > currentSlide ? 1 : -1)}
                aria-label={`Show ${item.title}`}
                aria-current={index === currentSlide ? "true" : undefined}
                className="flex h-6 w-5 items-center justify-center"
              >
                <span
                  className={`h-2 w-2 rounded-full ${index === currentSlide ? "bg-white" : "bg-white/40"}`}
                />
              </button>
            ))}
          </div>
        </>
      )}

      <div className="absolute right-4 top-28 z-10 flex gap-3 md:bottom-12 md:right-20 md:top-auto">
        {(trailerSrc || movies.length > 1) && (
          <button
            type="button"
            onClick={() => setIsPaused((current) => !current)}
            aria-label={isPaused ? "Play the slider" : "Pause the slider"}
            className={stageButton}
          >
            {isPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
          </button>
        )}

        {isTrailerShowing && (
          <button
            type="button"
            onClick={() => setMuted((current) => !current)}
            aria-label={muted ? "Turn trailer sound on" : "Turn trailer sound off"}
            className={stageButton}
          >
            {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
          </button>
        )}
      </div>
    </section>
  );
}

export default Hero;
