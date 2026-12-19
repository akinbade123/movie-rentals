
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    ArrowLeft,
    AlertCircle,
    LoaderCircle,
    Play,
    RefreshCw,
    Volume2,
    VolumeX,
    Maximize,
} from "lucide-react";

import api from "../services/api";

function Watch() {
    const { id } = useParams();
    const navigate = useNavigate();
    const videoRef = useRef(null);

    const [movieUrl, setMovieUrl] = useState("");
    const [movie, setMovie] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    useEffect(() => {
        let cancelled = false;

        const loadMovie = async () => {
            setLoading(true);
            setError("");
            setMovieUrl("");

            try {
                if (!id) {
                    throw new Error("Movie ID is missing.");
                }

                // Request secure movie access from the backend.
                const response = await api.get(`/movies/${id}/watch`);

                const data = response?.data;

                if (!data?.movieUrl) {
                    throw new Error(
                        data?.message || "The movie video is unavailable."
                    );
                }

                if (cancelled) return;

                setMovieUrl(data.movieUrl);

                // Optional movie information returned by your backend.
                if (data.movie) {
                    setMovie(data.movie);
                }
            } catch (err) {
                if (cancelled) return;

                const status = err.response?.status;
                const message = err.response?.data?.message;

                if (status === 401) {
                    setError("Please sign in to watch this movie.");
                } else if (status === 403) {
                    setError(
                        message || "Your subscription is inactive. Please subscribe to continue."
                    );
                } else if (status === 404) {
                    setError(
                        message || "This movie has not been uploaded yet."
                    );
                } else {
                    setError(
                        message ||
                        err.message ||
                        "Unable to load this movie. Please try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadMovie();

        return () => {
            cancelled = true;
        };
    }, [id]);

    const handlePlay = async () => {
        const video = videoRef.current;

        if (!video) return;

        try {
            if (video.paused) {
                await video.play();
                setIsPlaying(true);
            } else {
                video.pause();
                setIsPlaying(false);
            }
        } catch {
            setError("Unable to play this video. Please try again.");
        }
    };

    const handleMute = () => {
        const video = videoRef.current;

        if (!video) return;

        video.muted = !video.muted;
        setIsMuted(video.muted);
    };

    const handleFullscreen = async () => {
        const video = videoRef.current;

        if (!video) return;

        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await video.requestFullscreen();
            }
        } catch {
            setError("Fullscreen is not available on this device.");
        }
    };

    const handleRetry = () => {
        window.location.reload();
    };

    return (
        <div className="min-h-screen bg-[#0d0907] text-white">

            <main className="mx-auto min-h-[calc(100vh-64px)] w-full max-w-[1600px] px-3 py-5 sm:px-6 lg:px-10">
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="mb-5 inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
                >
                    <ArrowLeft size={19} />
                    Back
                </button>

                {loading ? (
                    <div className="flex min-h-[65vh] flex-col items-center justify-center">
                        <LoaderCircle
                            size={42}
                            className="animate-spin text-sky-400"
                        />

                        <p className="mt-4 text-sm text-gray-400">
                            Preparing your movie...
                        </p>
                    </div>
                ) : error ? (
                    <div className="flex min-h-[65vh] items-center justify-center">
                        <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#1d160f] p-7 text-center shadow-2xl sm:p-10">
                            <AlertCircle
                                size={48}
                                className="mx-auto text-red-400"
                            />

                            <h1 className="mt-5 text-2xl font-bold">
                                Unable to play movie
                            </h1>

                            <p className="mt-3 text-sm leading-6 text-gray-400">
                                {error}
                            </p>

                            <div className="mt-7 flex flex-wrap justify-center gap-3">
                                {error.toLowerCase().includes("sign in") && (
                                    <button
                                        type="button"
                                        onClick={() => navigate("/signin")}
                                        className="rounded-lg bg-sky-500 px-5 py-3 font-semibold text-crown-ink transition hover:bg-sky-400"
                                    >
                                        Sign In
                                    </button>
                                )}

                                {error.toLowerCase().includes("subscription") && (
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/movies/${id}`)}
                                        className="rounded-lg bg-sky-500 px-5 py-3 font-semibold text-crown-ink transition hover:bg-sky-400"
                                    >
                                        Subscribe Now
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={handleRetry}
                                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-5 py-3 font-semibold transition hover:bg-white/10"
                                >
                                    <RefreshCw size={17} />
                                    Try Again
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/")}
                                    className="rounded-lg border border-white/20 px-5 py-3 font-semibold transition hover:bg-white/10"
                                >
                                    Home
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <section>
                        <div className="mb-4">
                            <h1 className="text-xl font-bold sm:text-2xl">
                                {movie?.title || "Now Playing"}
                            </h1>

                            <p className="mt-1 text-sm text-gray-400">
                                Enjoy your movie on CrownMovie.
                            </p>
                        </div>

                        <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black shadow-2xl">
                            <video
                                ref={videoRef}
                                src={movieUrl}
                                controls
                                autoPlay
                                playsInline
                                preload="metadata"
                                className="aspect-video max-h-[80vh] w-full bg-black object-contain"
                                onPlay={() => setIsPlaying(true)}
                                onPause={() => setIsPlaying(false)}
                                onVolumeChange={(event) =>
                                    setIsMuted(event.currentTarget.muted)
                                }
                                onError={() =>
                                    setError(
                                        "The movie could not be played. The video link may have expired or the video format may not be supported."
                                    )
                                }
                            >
                                Your browser does not support HTML5 video.
                            </video>

                            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1d160f] px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={handlePlay}
                                        aria-label={isPlaying ? "Pause movie" : "Play movie"}
                                        className="rounded-full p-2 transition hover:bg-white/10"
                                    >
                                        <Play size={21} />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleMute}
                                        aria-label={isMuted ? "Unmute" : "Mute"}
                                        className="rounded-full p-2 transition hover:bg-white/10"
                                    >
                                        {isMuted ? (
                                            <VolumeX size={21} />
                                        ) : (
                                            <Volume2 size={21} />
                                        )}
                                    </button>

                                    <span className="text-xs text-gray-400">
                                        CrownMovie
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleFullscreen}
                                    className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm transition hover:bg-white/10"
                                >
                                    <Maximize size={18} />
                                    Fullscreen
                                </button>
                            </div>
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
}

export default Watch;
