import { useState } from "react";

import { CrownMark } from "./Logo";

// Warm gradients for placeholders; one is picked per title so each
// movie keeps the same colours everywhere.
const PALETTES = [
    ["#7b2d26", "#e0a33c"],
    ["#1d3b2a", "#c9a227"],
    ["#5c2a4a", "#e27d60"],
    ["#3d2c1e", "#d18a0c"],
    ["#2b193d", "#f0a818"],
    ["#0b3d2e", "#2f9e6b"],
    ["#4a1c1c", "#e0603e"],
    ["#33200a", "#f5b81c"],
];

const pickPalette = (seed = "") => {
    let hash = 0;
    for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return PALETTES[Math.abs(hash) % PALETTES.length];
};

// Designed stand-in shown when a movie has no artwork or it fails to load.
export function ArtworkFallback({ title = "", showTitle = true, className = "" }) {
    const [from, to] = pickPalette(title);

    return (
        <div
            className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden ${className}`}
            style={{ background: `linear-gradient(150deg, ${from}, ${to})` }}
            aria-hidden={!showTitle}
        >
            <div className="adire-pattern absolute inset-0 opacity-70" />
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/55 to-transparent" />
            <CrownMark className="relative h-9 w-9 opacity-90 drop-shadow-lg" />
            {showTitle && title && (
                <p className="relative mt-3 line-clamp-2 px-4 text-center font-display text-base font-bold leading-snug text-white drop-shadow sm:text-lg">
                    {title}
                </p>
            )}
        </div>
    );
}

// <img> that swaps to the branded fallback if the source is missing or broken
// (for example while the storage bucket is unavailable).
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
