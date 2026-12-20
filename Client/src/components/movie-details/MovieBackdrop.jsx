import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

import Artwork from "../brand/Artwork";

// Wait this long on the picture before the trailer starts (milliseconds).
const PICTURE_TIME = 2500;

const stageButton =
    "flex h-12 w-12 items-center justify-center rounded-full border border-white/50 bg-crown-ink/60 text-white hover:border-white hover:bg-crown-ink";

// Full-width picture behind the movie title. The trailer plays over it once,
// silently at first, and pauses while it can't be seen.
function MovieBackdrop({ title, image, fallbackImage, blur, preview, isWide, trailer, isPaused }) {
    const rootRef = useRef(null);
    const videoRef = useRef(null);

    const [isPictureReady, setIsPictureReady] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const [isStarted, setIsStarted] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isFinished, setIsFinished] = useState(false);
    const [muted, setMuted] = useState(true);
    const [isStopped, setIsStopped] = useState(false);

    useEffect(() => {
        let inView = true;
        const update = () => setIsVisible(inView && !document.hidden);

        const observer = new IntersectionObserver(
            ([entry]) => {
                inView = entry.isIntersecting;
                update();
            },
            { threshold: 0.3 }
        );

        observer.observe(rootRef.current);
        document.addEventListener("visibilitychange", update);

        return () => {
            observer.disconnect();
            document.removeEventListener("visibilitychange", update);
        };
    }, []);

    useEffect(() => {
        if (!trailer) return undefined;

        const timer = window.setTimeout(() => setIsStarted(true), PICTURE_TIME);
        return () => window.clearTimeout(timer);
    }, [trailer]);

    useEffect(() => {
        const video = videoRef.current;

        if (!video || !isStarted || isFinished || !isVisible || isPaused || isStopped) {
            return undefined;
        }

        let active = true;

        video.play().catch(() => {
            if (!active) return;

            // Browsers can refuse sound, so try again silently.
            video.muted = true;
            setMuted(true);
            video.play().catch(() => {
                if (active) setIsFinished(true);
            });
        });

        return () => {
            active = false;
            video.pause();
        };
    }, [isStarted, isFinished, isVisible, isPaused, isStopped]);

    const showTrailer = isPlaying && !isFinished;

    return (
        <div ref={rootRef} className="absolute inset-0">
            {/* Posters are tall, so on wide screens they fill the right side only. */}
            <div
                className={`absolute inset-y-0 right-0 w-full ${isWide ? "" : "md:w-[62%] md:mask-l-from-45% md:mask-l-to-94%"}`}
            >
                <Artwork
                    src={image}
                    fallbackSrc={fallbackImage}
                    blur={isWide ? undefined : blur}
                    preview={isWide ? undefined : preview}
                    onLoad={() => setIsPictureReady(true)}
                    title={title}
                    alt=""
                    showTitle={false}
                    loading="eager"
                    imgClassName={`h-full w-full object-cover ${isWide ? "object-center" : "object-[50%_35%]"}`}
                />
            </div>

            {trailer && (
                <video
                    ref={videoRef}
                    // The picture comes first, so the trailer doesn't slow it down.
                    src={isPictureReady || isStarted ? trailer : undefined}
                    muted={muted}
                    playsInline
                    preload="auto"
                    onPlaying={() => setIsPlaying(true)}
                    onEnded={() => setIsFinished(true)}
                    onError={() => setIsFinished(true)}
                    className={`absolute inset-0 h-full w-full bg-crown-ink object-cover transition-opacity duration-700 ${showTrailer ? "opacity-100" : "opacity-0"}`}
                />
            )}

            {/* Shading that keeps the text readable over any picture or trailer */}
            <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-crown-ink from-5% via-crown-ink/55 via-35% to-transparent to-65% md:block" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4/5 bg-linear-to-t from-crown-ink from-25% via-crown-ink/75 via-55% to-transparent md:h-2/5 md:from-5% md:via-crown-ink/40" />

            {showTrailer && (
                <div className="absolute right-4 top-18 z-20 flex gap-3 md:bottom-12 md:right-12 md:top-auto">
                    <button
                        type="button"
                        onClick={() => setIsStopped((current) => !current)}
                        aria-label={isStopped ? "Play trailer" : "Pause trailer"}
                        className={stageButton}
                    >
                        {isStopped ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => setMuted((current) => !current)}
                        aria-label={muted ? "Turn trailer sound on" : "Turn trailer sound off"}
                        className={stageButton}
                    >
                        {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
                    </button>
                </div>
            )}
        </div>
    );
}

export default MovieBackdrop;
