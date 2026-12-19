import { useState } from "react";

// Flat poster colours for movies without artwork. One is picked per title,
// so each movie keeps the same colour everywhere.
const COLORS = ["#24427c", "#8c3f4b", "#2c5f7a", "#a94f43", "#3b4f80", "#5b3f5f"];

const pickColor = (seed = "") => {
    let hash = 0;
    for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return COLORS[Math.abs(hash) % COLORS.length];
};

// Plain title poster shown when a movie has no artwork or it fails to load.
export function ArtworkFallback({ title = "", showTitle = true, className = "" }) {
    return (
        <div
            className={`flex h-full w-full items-end overflow-hidden p-3 ${className}`}
            style={{ background: pickColor(title) }}
            aria-hidden={!showTitle}
        >
            {showTitle && title && (
                <p className="line-clamp-4 break-words font-display text-3xl font-extrabold leading-[0.9] text-white">
                    {title}
                </p>
            )}
        </div>
    );
}

// Pictures seen earlier in this visit appear at once instead of fading in.
const loadedPictures = new Set();

// <img> that fades in when ready. If the source is missing or broken it tries
// the fallback picture, then the title poster.
function Artwork({
    src,
    fallbackSrc,
    title = "",
    alt,
    className = "",
    imgClassName = "h-full w-full object-cover",
    showTitle = true,
    loading = "lazy",
    onLoad,
}) {
    const [failed, setFailed] = useState([]);
    const [loadedSrc, setLoadedSrc] = useState(null);

    const current = [src, fallbackSrc].find(
        (item) => item && !failed.includes(item)
    );

    if (!current) {
        return <ArtworkFallback title={title} showTitle={showTitle} className={className} />;
    }

    const isLoaded = loadedSrc === current || loadedPictures.has(current);

    return (
        <img
            src={current}
            alt={alt ?? title}
            loading={loading}
            decoding="async"
            fetchPriority={loading === "eager" ? "high" : undefined}
            draggable="false"
            onLoad={() => {
                loadedPictures.add(current);
                setLoadedSrc(current);
                onLoad?.();
            }}
            onError={() => setFailed((items) => [...items, current])}
            className={`${imgClassName} ${className} transition-opacity duration-300 ${isLoaded ? "opacity-100" : "opacity-0"}`}
        />
    );
}

export default Artwork;
