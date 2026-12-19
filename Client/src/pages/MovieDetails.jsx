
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
    Play,
} from "lucide-react";

import MovieRow from "../components/MovieRow";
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
    getMovieBackdrop,
    getMovieKey,
    getMovieTrailer,
    getYear,
    hasValidSubscription,
    isUserSignedIn,
    toList,
} from "../utils/movie";
import MovieInfoPanel from "../components/movie-details/MovieInfoPanel";
import AuthPromptModal from "../components/movie-details/AuthPromptModal";
import MovieBackdrop from "../components/movie-details/MovieBackdrop";
import TrailerDialog from "../components/movie-details/TrailerDialog";

const TABS = [
    { id: "related", label: "Related" },
    { id: "details", label: "Details" },
];

// Round button with its name underneath.
function ActionButton({ icon: Icon, label, isOn, onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={isOn}
            className="group flex w-16 flex-col items-center gap-2 whitespace-nowrap text-[13px] text-gray-200 sm:w-[4.5rem] sm:text-sm hover:text-white"
        >
            <span
                className={`flex h-12 w-12 items-center justify-center rounded-full group-hover:bg-white group-hover:text-crown-ink ${isOn
                    ? "bg-white text-crown-ink"
                    : "bg-crown-line/80 text-white"
                    }`}
            >
                <Icon size={21} />
            </span>
            {label}
        </button>
    );
}

function MovieDetails({ id }) {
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
    const [showTrailer, setShowTrailer] = useState(false);
    const [activeTab, setActiveTab] = useState("related");

    // Opening another movie from the list should start at the top.
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
    }, []);

    const handleTabKeys = (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

        const next = activeTab === "related" ? "details" : "related";
        setActiveTab(next);
        document.getElementById(`tab-${next}`)?.focus();
    };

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

    const trailer = movie ? getMovieTrailer(movie) : "";
    const genres = movie ? getGenres(movie) : "";
    const year = movie ? getYear(movie) : null;

    const directors = movie
        ? toList(movie.directors || movie.director)
        : [];

    const producers = movie
        ? toList(movie.producers || movie.producer)
        : [];

    const castMembers = movie ? toList(movie.cast) : [];

    const relatedMovies = allMovies.filter(
        (item) => getMovieKey(item) !== movieKey
    );

    // Movies sharing a genre with this one come first.
    const genreNames = movie ? toList(movie.genres || movie.genre) : [];
    const sharesGenre = (item) =>
        toList(item.genres || item.genre).some((name) => genreNames.includes(name));

    const similarMovies = relatedMovies.filter(sharesGenre);
    const otherMovies = relatedMovies.filter((item) => !sharesGenre(item));

    const primeButtonText = isStartingPrime
        ? "Please wait…"
        : hasActiveSubscription
            ? "Watch now"
            : "Subscribe to watch";

    // ==================================================
    // RENDER
    // ==================================================

    return (
        <div className="min-h-screen overflow-x-hidden bg-crown-ink text-white">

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
                    <h1 className="font-display text-5xl font-extrabold">
                        Movie unavailable
                    </h1>

                    <p className="mt-3 max-w-md text-gray-400">
                        {error || "We couldn't find this movie."}
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="mt-6 rounded-md bg-crown-coral px-5 py-3 font-bold text-crown-ink hover:bg-crown-coral-hi"
                    >
                        Go to home
                    </button>
                </main>
            ) : (
                <>
                    <main>
                        <section
                            aria-label={movie.title}
                            className="relative mt-12 flex min-h-[calc(100svh-3rem)] w-full overflow-hidden sm:mt-14 md:min-h-[clamp(560px,48vw,800px)] lg:mt-16"
                        >
                            <MovieBackdrop
                                title={movie.title}
                                image={getMovieBackdrop(movie)}
                                isWide={Boolean(movie.backdrop || movie.banner)}
                                trailer={trailer}
                                isPaused={showTrailer || showAuthModal}
                            />

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-md bg-crown-ink/80 px-3 py-2 font-medium text-white hover:text-crown-coral sm:left-6 md:bg-transparent md:pl-0 lg:left-12"
                            >
                                <ArrowLeft size={20} />
                                Back
                            </button>

                            <div className="relative z-10 flex w-full flex-col justify-end px-4 pb-8 pt-40 sm:px-6 md:justify-center md:pb-10 md:pt-20 lg:px-12">
                                <div className="max-w-xl">
                                    <h1 className="wrap-break-words font-display text-6xl font-extrabold leading-[0.88] text-white sm:text-7xl lg:text-8xl">
                                        {movie.title}
                                    </h1>

                                    <p className="mt-4 line-clamp-4 max-w-[54ch] text-lg leading-7 text-gray-100">
                                        {movie.description || "No description is available for this movie yet."}
                                    </p>

                                    <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-gray-200">
                                        {Number(movie.rating) > 0 && (
                                            <span>{Number(movie.rating).toFixed(1)} out of 10</span>
                                        )}
                                        {year && <span>{year}</span>}
                                        {movie.duration && <span>{movie.duration} min</span>}
                                        {genres && <span>{genres}</span>}
                                    </p>

                                    <p className="mt-5 flex items-center gap-2 font-semibold text-white">
                                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-crown-coral text-crown-ink">
                                            <Check size={14} strokeWidth={3.5} />
                                        </span>
                                        {hasActiveSubscription
                                            ? `Included with your ${BRAND.planName}`
                                            : `Watch with ${BRAND.planName}, ${BRAND.planPrice} for ${BRAND.planPeriod}`}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={handlePrimeClick}
                                        disabled={isStartingPrime || checkingSubscription}
                                        className="mt-4 flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-crown-coral px-8 text-lg font-bold text-crown-ink hover:bg-crown-coral-hi disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-72"
                                    >
                                        {hasActiveSubscription && <Play size={20} fill="currentColor" />}
                                        {checkingSubscription ? "Checking your pass…" : primeButtonText}
                                    </button>

                                    <div className="-ml-2 mt-6 flex flex-wrap gap-y-4 sm:gap-x-1">
                                        {trailer && (
                                            <ActionButton
                                                icon={Clapperboard}
                                                label="Trailer"
                                                onClick={() => setShowTrailer(true)}
                                            />
                                        )}
                                        <ActionButton
                                            icon={isSaved ? Check : Plus}
                                            label="My List"
                                            isOn={isSaved}
                                            onClick={handleToggleWatchlist}
                                        />
                                        <ActionButton
                                            icon={ThumbsUp}
                                            label="Like"
                                            isOn={reaction === "like"}
                                            onClick={() =>
                                                setReaction((current) => (current === "like" ? null : "like"))
                                            }
                                        />
                                        <ActionButton
                                            icon={ThumbsDown}
                                            label="Not for me"
                                            isOn={reaction === "dislike"}
                                            onClick={() =>
                                                setReaction((current) => (current === "dislike" ? null : "dislike"))
                                            }
                                        />
                                        <ActionButton icon={Share2} label="Share" onClick={handleShare} />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* RELATED AND DETAILS TABS */}

                        <div
                            role="tablist"
                            aria-label="More about this movie"
                            onKeyDown={handleTabKeys}
                            className="mt-4 flex gap-8 px-4 sm:px-6 lg:px-12"
                        >
                            {TABS.map((tab) => (
                                <button
                                    key={tab.id}
                                    id={`tab-${tab.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === tab.id}
                                    aria-controls={`panel-${tab.id}`}
                                    tabIndex={activeTab === tab.id ? 0 : -1}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`border-b-[3px] pb-2 text-xl font-bold ${activeTab === tab.id
                                        ? "border-crown-coral text-white"
                                        : "border-transparent text-crown-muted hover:text-white"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div
                            id={`panel-${activeTab}`}
                            role="tabpanel"
                            aria-labelledby={`tab-${activeTab}`}
                            className="min-h-80 py-6"
                        >
                            {activeTab === "related" ? (
                                <>
                                    <MovieRow title="More like this" movies={similarMovies} />
                                    <MovieRow title="More movies" movies={otherMovies} />

                                    {relatedMovies.length === 0 && (
                                        <p className="px-4 text-crown-muted sm:px-6 lg:px-12">
                                            There are no other movies yet.
                                        </p>
                                    )}
                                </>
                            ) : (
                                <div className="px-4 sm:px-6 lg:px-12">
                                    <MovieInfoPanel
                                        movie={movie}
                                        genres={genres}
                                        year={year}
                                        directors={directors}
                                        producers={producers}
                                        cast={castMembers}
                                    />
                                </div>
                            )}
                        </div>
                    </main>
                </>
            )}

            {showTrailer && (
                <TrailerDialog
                    title={movie.title}
                    src={trailer}
                    onClose={() => setShowTrailer(false)}
                />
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

// Start fresh for each movie, so the open tab and likes don't carry over.
function MovieDetailsPage() {
    const { id } = useParams();
    return <MovieDetails key={id} id={id} />;
}

export default MovieDetailsPage;
