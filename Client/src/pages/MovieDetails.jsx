
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Clapperboard,
    Plus,
    Check,
    ThumbsUp,
    ThumbsDown,
    Share2,
    Star,
    Clock,
    Megaphone,
    Play,
} from "lucide-react";

import MovieRow from "../components/MovieRow";
import Artwork from "../components/brand/Artwork";
import { CrownMark } from "../components/brand/Logo";
import { BRAND } from "../brand";

import {
    getMovies,
    getMySubscription,
    initializeSubscription,
} from "../services/api";
import useWatchlist from "../hooks/useWatchlist";
import {
    getGenres,
    getMovieArray,
    getMovieImage,
    getMovieKey,
    getMovieTrailer,
    getYear,
    hasValidSubscription,
    isUserSignedIn,
    toList,
} from "../utils/movie";
import MovieInfoPanel from "../components/movie-details/MovieInfoPanel";
import AuthPromptModal from "../components/movie-details/AuthPromptModal";

function MovieDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [movie, setMovie] = useState(null);
    const [allMovies, setAllMovies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const { isSaved: isMovieSaved, toggle: toggleWatchlist } = useWatchlist();
    const [reaction, setReaction] = useState(null);


    const [isStartingPrime, setIsStartingPrime] = useState(false);
    const [hasActiveSubscription, setHasActiveSubscription] =
        useState(false);
    const [checkingSubscription, setCheckingSubscription] = useState(false);

    const [showAuthModal, setShowAuthModal] = useState(false);

    // ==================================================
    // CHECK SUBSCRIPTION WHEN PAGE LOADS
    // ==================================================

    useEffect(() => {
        let cancelled = false;

        const checkSubscription = async () => {
            if (!isUserSignedIn()) {
                setHasActiveSubscription(false);
                return;
            }

            setCheckingSubscription(true);

            try {
                const response = await getMySubscription();

                if (!cancelled) {
                    setHasActiveSubscription(
                        hasValidSubscription(response)
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    setHasActiveSubscription(false);

                    if (err.response?.status === 401) {
                        console.info(
                            "Please sign in to check your subscription."
                        );
                    }
                }
            } finally {
                if (!cancelled) {
                    setCheckingSubscription(false);
                }
            }
        };

        checkSubscription();

        return () => {
            cancelled = true;
        };
    }, []);

    // ==================================================
    // PRIME SUBSCRIPTION AND PAYMENT
    // ==================================================

    const handlePrimeClick = async () => {
        if (isStartingPrime) return;

        const movieId = movie?._id || movie?.id;

        if (!movieId) {
            alert("Movie information is unavailable.");
            return;
        }

        // The user must sign in before subscribing or watching.
        if (!isUserSignedIn()) {
            sessionStorage.setItem("pendingMovieId", String(movieId));
            setShowAuthModal(true);
            return;
        }

        setIsStartingPrime(true);

        try {
            // Always check the backend before initializing payment.
            const subscriptionResponse = await getMySubscription();

            const active = hasValidSubscription(subscriptionResponse);

            setHasActiveSubscription(active);

            // An active subscriber can watch every movie.
            if (active) {
                sessionStorage.removeItem("pendingMovieId");
                navigate(`/watch/${movieId}`);
                return;
            }

            // Remember the selected movie before payment.
            sessionStorage.setItem("pendingMovieId", String(movieId));

            // No active subscription: initialize Paystack payment.
            const paymentResponse = await initializeSubscription();

            const paymentData =
                paymentResponse?.data ?? paymentResponse;

            // Handle the response returned by the backend.
            if (paymentData?.subscribed === true) {
                setHasActiveSubscription(true);
                sessionStorage.removeItem("pendingMovieId");
                navigate(`/watch/${movieId}`);
                return;
            }

            const authorizationUrl =
                paymentData?.authorizationUrl ||
                paymentData?.data?.authorizationUrl ||
                paymentData?.authorization_url ||
                paymentData?.data?.authorization_url;

            if (!authorizationUrl) {
                throw new Error(
                    paymentData?.message ||
                    "Unable to initialize payment. Please try again."
                );
            }

            // Redirect the user to Paystack checkout.
            window.location.assign(authorizationUrl);
        } catch (err) {
            if (err.response?.status === 401) {
                sessionStorage.setItem("pendingMovieId", String(movieId));
                setShowAuthModal(true);
                return;
            }

            if (err.response?.status === 409) {
                // The backend may return 409 when the user is already active.
                try {
                    const response = await getMySubscription();

                    if (hasValidSubscription(response)) {
                        setHasActiveSubscription(true);
                        sessionStorage.removeItem("pendingMovieId");
                        navigate(`/watch/${movieId}`);
                        return;
                    }
                } catch {
                    // Show the original error below.
                }
            }

            alert(
                err.response?.data?.message ||
                err.message ||
                "Something went wrong. Please try again."
            );
        } finally {
            setIsStartingPrime(false);
        }
    };

    // ==================================================
    // LOAD MOVIE INFORMATION
    // ==================================================

    useEffect(() => {
        let cancelled = false;

        const loadMovies = async () => {
            setLoading(true);
            setError("");
            setMovie(null);

            try {
                const response = await getMovies();
                const moviesList = getMovieArray(response);

                if (cancelled) return;

                setAllMovies(moviesList);

                const selectedMovie = moviesList.find((item) =>
                    [
                        item?._id,
                        item?.id,
                        item?.slug,
                        item?.title,
                    ].some(
                        (value) =>
                            value !== undefined &&
                            value !== null &&
                            String(value) === String(id)
                    )
                );

                if (!selectedMovie) {
                    setError("We couldn't find this movie.");
                } else {
                    setMovie(selectedMovie);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.status
                            ? `Unable to load this movie. Server status: ${err.response.status}.`
                            : err.message || "Unable to load movie details."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadMovies();

        return () => {
            cancelled = true;
        };
    }, [id]);

    // ==================================================
    // SAVE WATCHLIST
    // ==================================================

    const movieKey = movie ? getMovieKey(movie) : "";
    const isSaved = Boolean(movie && isMovieSaved(movie));

    const handleToggleWatchlist = () => {
        if (!movie) return;

        toggleWatchlist(movie).catch(() => {
            // The store already reverted the button state.
        });
    };

    // ==================================================
    // SHARE MOVIE
    // ==================================================

    const handleShare = async () => {
        const url = window.location.href;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: movie.title,
                    url,
                });
            } else if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(url);
                window.alert("Movie link copied.");
            } else {
                window.prompt("Copy this movie link:", url);
            }
        } catch (err) {
            if (err.name !== "AbortError") {
                console.error("Sharing failed:", err);
            }
        }
    };

    // ==================================================
    // MOVIE DATA
    // ==================================================

    const backdrop = movie ? getMovieImage(movie) : "";
    const trailer = movie ? getMovieTrailer(movie) : "";
    const genres = movie ? getGenres(movie) : "";
    const year = movie ? getYear(movie) : null;

    const detailsGenres = movie
        ? toList(movie.genres || movie.genre)
        : [];

    const directors = movie
        ? toList(movie.directors || movie.director)
        : [];

    const producers = movie
        ? toList(movie.producers || movie.producer)
        : [];

    const castMembers = movie ? toList(movie.cast) : [];

    const isSeries =
        Boolean(movie?.seasons) ||
        Boolean(movie?.seasonCount) ||
        Boolean(movie?.numberOfSeasons) ||
        movie?.type?.toLowerCase?.().includes("series");

    const relatedMovies = allMovies.filter(
        (item) => getMovieKey(item) !== movieKey
    );


    const primeButtonText = isStartingPrime
        ? "Please wait…"
        : hasActiveSubscription
            ? "Play"
            : "Subscribe";

    // ==================================================
    // RENDER
    // ==================================================

    return (
        <div className="min-h-screen overflow-x-hidden bg-[#0d0907] text-white">

            {loading ? (
                <main className="flex min-h-[70vh] items-center justify-center px-5">
                    <div className="text-center">
                        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-sky-400" />

                        <p className="mt-4 text-sm text-gray-400">
                            Loading movie details...
                        </p>
                    </div>
                </main>
            ) : error || !movie ? (
                <main className="flex min-h-[70vh] flex-col items-center justify-center px-5 text-center">
                    <h1 className="text-2xl font-bold">
                        Movie unavailable
                    </h1>

                    <p className="mt-3 max-w-md text-gray-400">
                        {error || "We couldn't find this movie."}
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="mt-6 rounded-md bg-sky-600 px-5 py-3 font-semibold hover:bg-sky-500"
                    >
                        Return Home
                    </button>
                </main>
            ) : (
                <>
                    {/* CINEMATIC MOVIE HERO */}

                    <main className="relative overflow-hidden bg-[#0d0907]">
                        <div className="absolute inset-0">
                            <Artwork
                                src={backdrop}
                                title={movie.title}
                                alt=""
                                showTitle={false}
                                loading="eager"
                                imgClassName="absolute inset-0 h-full w-full object-cover object-[62%_center] sm:object-center"
                            />
                        </div>

                        <div className="absolute inset-0 bg-black/30" />
                        <div className="absolute inset-0 bg-linear-to-r from-[#0d0907] via-[#0d0907]/85 to-[#0d0907]/25" />
                        <div className="absolute inset-0 bg-linear-to-t from-[#0d0907] via-[#0d0907]/20 to-black/40" />

                        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 pb-14 pt-20 sm:px-7 sm:pt-24 lg:px-10 lg:pt-28">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-sm text-white/85 backdrop-blur transition hover:border-crown-gold/60 hover:text-white"
                            >
                                <ArrowLeft size={17} />
                                Back
                            </button>

                            <h1 className="max-w-4xl wrap-break-words font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-crown-cream drop-shadow-lg sm:text-5xl lg:text-7xl">
                                {movie.title}
                            </h1>

                            <div className="mt-8 grid grid-cols-1 items-start gap-7 sm:mt-10 md:grid-cols-[minmax(280px,370px)_minmax(0,1fr)] md:gap-7 lg:gap-10">
                                {/* MOVIE ACTIONS */}

                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                                        {trailer && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    window.open(
                                                        trailer,
                                                        "_blank",
                                                        "noopener,noreferrer"
                                                    )
                                                }
                                                title="Watch trailer"
                                                aria-label="Watch trailer"
                                                className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/25 bg-black/30 backdrop-blur transition hover:border-crown-gold hover:text-crown-gold sm:h-12 sm:w-12"
                                            >
                                                <Clapperboard size={21} />
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleToggleWatchlist}
                                            title={isSaved ? "Remove from Watchlist" : "Add to Watchlist"}
                                            aria-label={isSaved ? "Remove from watchlist" : "Add to watchlist"}
                                            aria-pressed={isSaved}
                                            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/25 bg-black/30 backdrop-blur transition hover:border-crown-gold hover:text-crown-gold sm:h-12 sm:w-12"
                                        >
                                            {isSaved ? (
                                                <Check size={23} className="text-sky-300" />
                                            ) : (
                                                <Plus size={27} />
                                            )}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReaction((current) =>
                                                    current === "like" ? null : "like"
                                                )
                                            }
                                            aria-label="Like this movie"
                                            aria-pressed={reaction === "like"}
                                            className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition sm:h-12 sm:w-12 ${reaction === "like"
                                                    ? "border-sky-400 bg-sky-400/20 text-sky-300"
                                                    : "border-white/25 bg-black/30 hover:border-crown-gold hover:text-crown-gold"
                                                }`}
                                        >
                                            <ThumbsUp size={22} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReaction((current) =>
                                                    current === "dislike" ? null : "dislike"
                                                )
                                            }
                                            aria-label="Dislike this movie"
                                            aria-pressed={reaction === "dislike"}
                                            className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition sm:h-12 sm:w-12 ${reaction === "dislike"
                                                    ? "border-sky-400 bg-sky-400/20 text-sky-300"
                                                    : "border-white/25 bg-black/30 hover:border-crown-gold hover:text-crown-gold"
                                                }`}
                                        >
                                            <ThumbsDown size={22} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleShare}
                                            title="Share"
                                            aria-label="Share movie"
                                            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/25 bg-black/30 backdrop-blur transition hover:border-crown-gold hover:text-crown-gold sm:h-12 sm:w-12"
                                        >
                                            <Share2 size={22} />
                                        </button>
                                    </div>

                                    {/* PRIME SUBSCRIPTION / WATCH BUTTON */}

                                    <button
                                        type="button"
                                        onClick={handlePrimeClick}
                                        disabled={isStartingPrime || checkingSubscription}
                                        className="group mt-5 flex min-h-[68px] w-full items-center justify-between gap-3 overflow-hidden rounded-2xl bg-linear-to-r from-crown-gold-hi via-crown-gold to-[#e08a2c] px-4 py-3 text-crown-ink shadow-xl shadow-crown-gold/20 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:px-5"
                                    >
                                        <span className="flex items-center gap-3">
                                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-crown-ink">
                                                {hasActiveSubscription ? (
                                                    <Play size={18} className="text-crown-gold" fill="currentColor" />
                                                ) : (
                                                    <CrownMark className="h-6 w-6" />
                                                )}
                                            </span>
                                            <span className="text-left">
                                                <span className="block text-lg font-extrabold leading-5">
                                                    {hasActiveSubscription ? "Watch now" : BRAND.planName}
                                                </span>
                                                <span className="block text-xs font-semibold text-crown-ink/70">
                                                    {hasActiveSubscription
                                                        ? "Included with your pass"
                                                        : `${BRAND.planPrice} / ${BRAND.planPeriod}`}
                                                </span>
                                            </span>
                                        </span>

                                        <span className="rounded-full bg-crown-ink/90 px-3.5 py-1.5 text-right text-xs font-bold text-crown-gold sm:text-sm">
                                            {checkingSubscription
                                                ? "Checking…"
                                                : primeButtonText}
                                        </span>
                                    </button>

                                    <p className="mt-2.5 text-xs text-white/60">
                                        {hasActiveSubscription
                                            ? "Your Crown Pass gives you access to the full catalogue."
                                            : `Unlimited movies for ${BRAND.planPeriod}. Cancel anytime.`}
                                    </p>
                                </div>

                                {/* HERO DESCRIPTION */}

                                <div className="min-w-0 pt-0 md:pt-1">
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                                        <span className="rounded-full border border-crown-gold/50 px-3 py-1 text-[11px] font-bold tracking-[0.2em] text-crown-gold">
                                            {isSeries ? "SERIES" : "MOVIE"}
                                        </span>

                                        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#5fd39b]">
                                            <Megaphone size={18} />
                                            {isSeries
                                                ? "Explore the series"
                                                : `Included with ${BRAND.planName}`}
                                        </span>
                                    </div>

                                    <p className="mt-5 max-w-4xl text-sm font-semibold leading-6 tracking-wide text-white/95 sm:text-base sm:leading-7">
                                        {movie.description || "Discover this title on CrownMovie."}
                                    </p>

                                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/80">
                                        {genres && (
                                            <span className="font-semibold text-white underline decoration-white/50 underline-offset-4">
                                                {genres}
                                            </span>
                                        )}

                                        {year && <span>{year}</span>}

                                        {movie.duration && (
                                            <span>{movie.duration} min</span>
                                        )}

                                        {movie.rating != null && movie.rating !== "" && (
                                            <span className="flex items-center gap-1.5">
                                                <Star
                                                    size={15}
                                                    fill="currentColor"
                                                    className="text-yellow-400"
                                                />
                                                {Number.isFinite(Number(movie.rating))
                                                    ? Number(movie.rating).toFixed(1)
                                                    : movie.rating}
                                            </span>
                                        )}

                                        {movie.seasonCount && (
                                            <span>{movie.seasonCount} seasons</span>
                                        )}
                                    </div>

                                    {(movie.director || movie.cast) && (
                                        <p className="mt-5 text-sm leading-6 text-white/65">
                                            {movie.director && (
                                                <>
                                                    Director:{" "}
                                                    <span className="font-semibold text-white/90">
                                                        {toList(movie.director).join(", ") || movie.director}
                                                    </span>
                                                </>
                                            )}

                                            {movie.director && movie.cast && (
                                                <span className="mx-2">•</span>
                                            )}

                                            {movie.cast && (
                                                <>
                                                    Cast:{" "}
                                                    <span className="font-semibold text-white/90">
                                                        {toList(movie.cast).join(", ")}
                                                    </span>
                                                </>
                                            )}
                                        </p>
                                    )}

                                    <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
                                        {(movie.contentRating || movie.ageRating) && (
                                            <span className="rounded bg-white/20 px-2 py-1">
                                                {movie.contentRating || movie.ageRating}
                                            </span>
                                        )}

                                        {movie.language && (
                                            <span className="rounded bg-white/20 px-2 py-1">
                                                {movie.language}
                                            </span>
                                        )}

                                        {movie.closedCaptions && (
                                            <span className="rounded bg-white/20 px-2 py-1">
                                                CC
                                            </span>
                                        )}
                                    </div>

                                    {movie.duration && (
                                        <p className="mt-4 flex items-center gap-2 text-xs text-white/60 md:hidden">
                                            <Clock size={14} />
                                            Runtime: {movie.duration} minutes
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </main>

                    {/* MORE MOVIES */}

                    {relatedMovies.length > 0 && (
                        <div className="relative z-10 bg-[#0d0907] pb-8 pt-3">
                            <MovieRow
                                title="More Movies to Explore"
                                movies={relatedMovies}
                            />
                        </div>
                    )}

                    <MovieInfoPanel
                        movie={movie}
                        genres={detailsGenres}
                        year={year}
                        directors={directors}
                        producers={producers}
                        cast={castMembers}
                    />
                </>
            )}

            

            {showAuthModal && (
                <AuthPromptModal
                    movie={movie}
                    onClose={() => setShowAuthModal(false)}
                />
            )}



        </div>
    );
}

export default MovieDetails;
