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

// <img> that swaps to the title poster if the source is missing or broken.
function Artwork({
    src,
    title = "",
    alt,
    className = "",
    imgClassName = "h-full w-full object-cover",
    showTitle = true,
    loading = "lazy",
}) {
    const [failedSrc, setFailedSrc] = useState(null);
    const broken = !src || failedSrc === src;

    if (broken) {
        return <ArtworkFallback title={title} showTitle={showTitle} className={className} />;
    }

    return (
        <img
            src={src}
            alt={alt ?? title}
            loading={loading}
            draggable="false"
            onError={() => setFailedSrc(src)}
            className={`${imgClassName} ${className}`}
        />
    );
}

export default Artwork;
