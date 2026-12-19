import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, LoaderCircle } from "lucide-react";

import { SlowNotice } from "../components/Skeletons";
import useMovies from "../hooks/useMovies";
import api from "../services/api";
import { getMovieKey } from "../utils/movie";
import { formatTime, getProgress, saveProgress } from "../utils/watchProgress";

const SAVE_EVERY = 5; // seconds of playback
const RECOVERY_GAP = 60 * 1000;

const primaryButton =
    "rounded-md bg-crown-coral px-5 py-3 font-bold text-crown-ink hover:bg-crown-coral-hi";
const secondaryButton =
    "rounded-md bg-crown-raised px-5 py-3 font-semibold text-white hover:bg-crown-line";

// Turn a failed request into a message and the most useful next step.
const explainError = (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const message = typeof data === "string" ? data : data?.message;

    if (status === 401) {
        return { text: "Please sign in to watch this movie.", action: "signin" };
    }
    if (status === 403) {
        return {
            text: message || "Your pass has ended. Subscribe to keep watching.",
            action: "subscribe",
        };
    }
    if (status === 404) {
        return { text: message || "This movie hasn't been uploaded yet." };
    }

    return {
        text: "We couldn't load this movie. Check your connection and try again.",
        action: "retry",
    };
};

function Player({ id }) {
    const navigate = useNavigate();
    const { movies } = useMovies();

    const videoRef = useRef(null);
    const startAtRef = useRef(getProgress(id));
    const savedAtRef = useRef(0);
    const recoveredAtRef = useRef(0);

    const [video, setVideo] = useState(null);
    const [error, setError] = useState(null);
    const [attempt, setAttempt] = useState(0);
    const [isBuffering, setIsBuffering] = useState(true);
    const [resumedFrom, setResumedFrom] = useState(0);

    useEffect(() => {
        let cancelled = false;

        api.get(`/movies/${id}/watch`)
            .then(({ data }) => {
                if (cancelled) return;

                if (data?.movieUrl) {
                    setVideo({ url: data.movieUrl, title: data.movie?.title });
                } else {
                    setError({ text: data?.message || "This movie is unavailable right now.", action: "retry" });
                }
            })
            .catch((requestError) => {
                if (!cancelled) setError(explainError(requestError));
            });

        return () => {
            cancelled = true;
        };
    }, [id, attempt]);

    // Save the place when leaving the page or closing the tab.
    useEffect(() => {
        const element = videoRef.current;
        if (!element) return undefined;

        const save = () => {
            // Nothing has been watched until the saved place is restored.
            if (startAtRef.current === 0) {
                saveProgress(id, element.currentTime, element.duration);
            }
        };

        window.addEventListener("pagehide", save);

        return () => {
            save();
            window.removeEventListener("pagehide", save);
        };
    }, [id, video]);

    const title =
        video?.title ||
        movies.find((movie) => getMovieKey(movie) === id)?.title ||
        "Now playing";

    const reload = () => {
        setError(null);
        setVideo(null);
        setIsBuffering(true);
        setAttempt((count) => count + 1);
    };

    const handleLoadedMetadata = (event) => {
        const element = event.currentTarget;
        const startAt = startAtRef.current;
        startAtRef.current = 0;

        if (startAt > 0 && startAt < element.duration - 5) {
            element.currentTime = startAt;
            savedAtRef.current = startAt;
            setResumedFrom(startAt);
        }
    };

    const handleTimeUpdate = (event) => {
        const { currentTime, duration } = event.currentTarget;

        if (Math.abs(currentTime - savedAtRef.current) >= SAVE_EVERY) {
            savedAtRef.current = currentTime;
            saveProgress(id, currentTime, duration);
        }
    };

    // Movie links expire. Get a new one and carry on from the same place.
    const handleVideoError = (event) => {
        const now = Date.now();

        if (now - recoveredAtRef.current > RECOVERY_GAP) {
            recoveredAtRef.current = now;
            startAtRef.current = event.currentTarget.currentTime || startAtRef.current;
            reload();
            return;
        }

        setError({
            text: "This movie stopped playing. Check your connection and try again.",
            action: "retry",
        });
    };

    const startOver = () => {
        videoRef.current.currentTime = 0;
        setResumedFrom(0);
        videoRef.current.play().catch(() => {});
    };

    return (
        <main className="mx-auto min-h-screen w-full max-w-[1600px] bg-crown-ink px-3 pb-8 pt-16 text-white sm:px-6 lg:px-12 lg:pt-20">
            <div className="mb-3 flex items-center gap-4">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-md py-2 pr-3 font-medium text-gray-200 hover:text-white"
                >
                    <ArrowLeft size={20} />
                    Back
                </button>

                <h1 className="truncate pb-1 font-display text-3xl font-bold leading-none sm:text-4xl">
                    {title}
                </h1>
            </div>

            {error ? (
                <div role="alert" className="flex min-h-[60vh] flex-col justify-center">
                    <h2 className="font-display text-5xl font-extrabold leading-none">
                        Can't play this movie
                    </h2>
                    <p className="mt-3 max-w-lg leading-7 text-crown-muted">{error.text}</p>

                    <div className="mt-6 flex flex-wrap gap-3">
                        {error.action === "signin" && (
                            <button type="button" onClick={() => navigate("/signin")} className={primaryButton}>
                                Sign in
                            </button>
                        )}
                        {error.action === "subscribe" && (
                            <button type="button" onClick={() => navigate(`/movies/${id}`)} className={primaryButton}>
                                Subscribe
                            </button>
                        )}
                        {error.action === "retry" && (
                            <button type="button" onClick={reload} className={primaryButton}>
                                Try again
                            </button>
                        )}
                        <button type="button" onClick={() => navigate("/")} className={secondaryButton}>
                            Go to home
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div className="relative aspect-video max-h-[80vh] w-full overflow-hidden rounded bg-black">
                        {video && (
                            <video
                                ref={videoRef}
                                src={video.url}
                                controls
                                autoPlay
                                playsInline
                                preload="auto"
                                className="h-full w-full object-contain"
                                onLoadedMetadata={handleLoadedMetadata}
                                onTimeUpdate={handleTimeUpdate}
                                onWaiting={() => setIsBuffering(true)}
                                onPlaying={() => setIsBuffering(false)}
                                onCanPlay={() => setIsBuffering(false)}
                                onError={handleVideoError}
                            />
                        )}

                        {isBuffering && (
                            <div
                                role="status"
                                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4"
                            >
                                <LoaderCircle size={52} className="animate-spin text-crown-coral" />
                                <span className="font-medium">
                                    {video ? "Loading video" : "Getting your movie ready"}
                                </span>
                            </div>
                        )}
                    </div>

                    {resumedFrom > 0 ? (
                        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-crown-muted">
                            Resumed from {formatTime(resumedFrom)}
                            <button
                                type="button"
                                onClick={startOver}
                                className="font-semibold text-white underline underline-offset-4 hover:text-crown-coral"
                            >
                                Start from the beginning
                            </button>
                        </p>
                    ) : (
                        !video && <SlowNotice className="mt-4" />
                    )}
                </>
            )}
        </main>
    );
}

// Start fresh for each movie.
function Watch() {
    const { id } = useParams();
    return <Player key={id} id={id} />;
}

export default Watch;
